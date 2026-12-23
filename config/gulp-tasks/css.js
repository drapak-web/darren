import cleanCss from 'gulp-clean-css';
import webpcss from 'gulp-webpcss';
import autoprefixer from 'gulp-autoprefixer';

export const css = () => {
	return app.gulp.src(`${app.path.build.css}style.css`, {})
		.pipe(app.plugins.plumber(
			app.plugins.notify.onError({
				title: "CSS",
				message: "Error: <%= error.message %>"
			})))
		// Групування медіазапитів вимкнено: воно змінює порядок правил,
		// і збірка починає відрізнятись від dev-режиму
		.pipe(
			app.plugins.if(
				app.isBuild,
				autoprefixer({
					grid: false,
					overrideBrowserslist: ["last 1 versions"],
					cascade: true
				})
			)
		)
		/*
		.pipe(
			app.plugins.if(
				app.isWebP,
				app.plugins.if(
					app.isBuild,
					webpcss(
						{
							webpClass: ".webp",
							noWebpClass: ".no-webp"
						}
					)
				)
			)
		)
		*/
		.pipe(
			app.plugins.if(
				app.isBuild,
				cleanCss({
					format: 'beautify',
					level: {
						1: {
							tidySelectors: false
						}
					}
				})
			)
		)
		.pipe(app.gulp.dest(app.path.build.css))
		.pipe(
			app.plugins.if(
				app.isBuild,
				cleanCss({
					level: {
						1: {
							tidySelectors: false
						}
					}
				})
			)
		)
		.pipe(app.plugins.rename({ suffix: ".min" }))
		.pipe(app.gulp.dest(app.path.build.css));
}