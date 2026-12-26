// Робить з готової збірки dist/ PHP-версію сайту: спільні частини - в includes/, стилі й картинки - в assets/
// Запуск: npm run build, потім npm run php. Результат - у ../php (поруч з репозиторієм)
import fs from 'fs';
import path from 'path';

const dist = path.resolve(process.argv[2] || 'dist');
const out = path.resolve(process.argv[3] || '../php');
const here = import.meta.dirname;

const cut = (text, from, to, name) => {
	const a = text.indexOf(from);
	const b = to ? text.indexOf(to, a) : text.length;
	if (a < 0 || b < 0) throw new Error(`${name}: не знайдено ${a < 0 ? from : to}`);
	return text.slice(a, b);
};
const swap = (text, from, to, name) => {
	if (!text.includes(from)) throw new Error(`${name}: не знайдено ${from}`);
	return text.replaceAll(from, to);
};
// Шляхи від кореня сайту: файли - /assets/..., сторінки - /keet
const paths = text => text
	.replace(/(href|src|poster)="((?:css|js|img|files|fonts)\/|favicon\.ico)/g, '$1="/assets/$2')
	.replace(/srcset="([^"]*)"/g, (_, set) => `srcset="${set.replace(/(^|,\s*)img\//g, '$1/assets/img/')}"`)
	.replace(/srcset='([^']*)'/g, (_, set) => `srcset='${set.replace(/(^|,\s*)img\//g, '$1/assets/img/')}'`)
	.replace(/href="index\.html(#[^"]*)?"/g, (_, hash = '') => `href="/${hash}"`)
	.replace(/href="([a-z0-9-]+)\.html"/g, 'href="/$1"');
// Пошта: замість відкритого посилання - функція з header.php
const mail = text => text.replace(/<a ([^>]*)href="mailto:([^"]+)"([^>]*)>\2<\/a>/g, (_, before, email, after) => {
	const cls = after.match(/class="([^"]*)"/)[1];
	return `<?php echo hide_email('${email}', '${cls}'${before.includes('data-animate-item') ? ", 'data-animate-item'" : ''}); ?>`;
});
const phpString = text => `'${text.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;

const parse = file => {
	const html = fs.readFileSync(path.join(dist, file), 'utf8').replace(/\r\n/g, '\n');
	const title = html.match(/<title>(.*?)<\/title>/)[1];
	const description = html.match(/<meta name="description" content="(.*?)">/)[1];
	const body = html.match(/<body data-theme="(\w+)"(?: class="([^"]*)")?>/);
	const head = cut(html, '<!DOCTYPE', '</head>', file)
		.replace(/\t<title>.*<\/title>\n/, '').replace(/\t<meta name="description".*\n/, '');
	const nav = cut(html, '<body', '<main', file).replace(/<body[^>]*>/, '<body>');
	const isProject = /menu__link _active"/.test(nav);
	const footer = cut(html, '<footer', '<script src=', file);
	const scripts = cut(html, '<script src=', null, file).trimEnd();
	return { file, title, description, theme: body[1], cls: body[2] || '', head, isProject, footer, scripts,
		nav: nav.replace(/((?:menu|header-scroll)__link) (?:_active)?"/g, '$1"'),
		navActive: nav,
		main: cut(html, '<main', '<footer', file).trimEnd() };
};

const pages = fs.readdirSync(dist).filter(f => f.endsWith('.html')).map(parse);
const base = pages.find(p => p.isProject);
// Спільні частини мають бути однакові на всіх сторінках, інакше винести їх не можна
for (const page of pages) {
	for (const part of ['head', 'nav', 'footer', 'scripts']) {
		if (page[part].replace(/\s+/g, '') !== base[part].replace(/\s+/g, '')) throw new Error(`${page.file}: ${part} відрізняється`);
	}
}

const header = `<?php
// Email link that spam bots can't read: the address is put together by JavaScript
if (!function_exists('hide_email')) {
	function hide_email($email, $class, $attributes = '')
	{
		$id = 'e' . mt_rand();
		$link = '<a ' . $attributes . ' href="mailto:' . $email . '" class="' . $class . '">' . $email . '</a>';
		return '<span id="' . $id . '" class="' . $class . '">' . str_replace('@', ' [at] ', $email) . '</span>'
			. '<script>document.getElementById("' . $id . '").outerHTML = atob("' . base64_encode($link) . '")</script>';
	}
}
?>
${paths(base.head).trimEnd()}
`;
const active = '<?php if (($projects ?? \'\') === \'yes\') echo \' _active\'; ?>';
let nav = `</head>

<?php // Theme of the page is set at the top of its file: $theme = 'light' or $theme = 'dark' ?>
${mail(paths(base.navActive))
		.replace('<body>', '<body data-theme="<?php echo $theme ?? \'light\'; ?>"<?php if (!empty($body_class)) echo \' class="\' . $body_class . \'"\'; ?>>')
		.replace(/\t<!-- Theme of this page.*\n/, '').trimEnd()}
`;
nav = swap(nav, ' _active"', `${active}"`, 'nav');

fs.rmSync(path.join(out, 'includes'), { recursive: true, force: true });
fs.rmSync(path.join(out, 'assets'), { recursive: true, force: true });
fs.mkdirSync(path.join(out, 'includes'), { recursive: true });
const write = (name, text) => fs.writeFileSync(path.join(out, name), text);
write('includes/header.php', header);
write('includes/nav.php', nav);
write('includes/footer.php', `\t\t${mail(paths(base.footer)).trimEnd()}\n`);
write('includes/footer-end.php', `\t${paths(base.scripts)}\n`);
for (const page of pages) {
	write(page.file.replace('.html', '.php'), `<?php
${page.isProject ? "$projects = 'yes';\n" : ''}$theme = '${page.theme}'; // 'light' or 'dark'
${page.cls ? `$body_class = ${phpString(page.cls)};\n` : ''}?>
<?php include __DIR__ . '/includes/header.php'; ?>
	<title>${page.title}</title>
	<meta name="description" content="${page.description}">
<?php include __DIR__ . '/includes/nav.php'; ?>
		${paths(page.main)}
<?php include __DIR__ . '/includes/footer.php'; ?>
<?php include __DIR__ . '/includes/footer-end.php'; ?>
`);
}
write('.htaccess', fs.readFileSync(path.join(here, 'htaccess.txt'), 'utf8').replace(/\r\n/g, '\n'));
for (const name of ['css', 'js', 'img', 'files', 'fonts', 'favicon.ico']) {
	fs.cpSync(path.join(dist, name), path.join(out, 'assets', name), { recursive: true });
}
console.log(`PHP-версія: ${out}, сторінок: ${pages.length}`);
