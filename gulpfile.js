const { series, src, dest, parallel, watch } = require("gulp");

const autoprefixer = require("gulp-autoprefixer");
const browsersync = require("browser-sync");
const babel = require('gulp-babel');
const concat = require("gulp-concat");
const CleanCSS = require("gulp-clean-css");
const del = require("del");
const fileinclude = require("gulp-file-include");
const npmdist = require("gulp-npm-dist");
const newer = require("gulp-newer");
const rename = require("gulp-rename");
const rtlcss = require("gulp-rtlcss");
const sourcemaps = require("gulp-sourcemaps");
const sass = require("gulp-sass")(require("sass"));
const uglify = require("gulp-uglify");

const pluginFile = require("./plugins.config"); // Import the plugins list

const paths = {
    baseSrc: "src/",                // source directory
    baseDist: "dist/",              // build directory  
};

const clean = function (done) {
    del.sync(paths.baseDist, done());
};

// Copying Third Party Plugins Assets
const plugins = function () {
    const out = paths.baseDist + "plugins/";

    pluginFile.forEach(({ name, assets, fonts, font, media, img, webfonts }) => {
        // Copy JS & CSS files
        if (assets) {
            assets.forEach((file) => {
                let folderType = file.endsWith(".css") ? "css" : "js"; // Check if file is CSS or JS
                src(file)
                    .pipe(dest(`${out}${name}/${folderType}/`));       // Place inside pluginName/css or pluginName/js
            });
        }

        // Copy font files
        if (fonts) {
            src(fonts)
                .pipe(dest(`${out}${name}/css/fonts/`));
        }

        // Copy font files
        if (font) {
            src(font)
                .pipe(dest(`${out}${name}/css/font/`));
        }

        if (img) {
            src(img)
                .pipe(dest(`${out}${name}/img/`));
        }

        if (media) {
            src(media)
                .pipe(dest(`${out}${name}/css/`));
        }

        if (webfonts) {
            src(webfonts)
                .pipe(dest(`${out}${name}/webfonts/`));
        }
    });

    return Promise.resolve();
};

const html = function () {
    const srcPath = paths.baseSrc + "/";
    const out = paths.baseDist;
    return src([
        srcPath + "*.html",
        srcPath + "*.ico", // favicon
        srcPath + "*.png",
    ])
        .pipe(
            fileinclude({
                prefix: "@@",
                basepath: "@file",
                indent: true,
            })
        )
        .pipe(dest(out));
};

const locales = function () {
    const outpdf = paths.baseDist + "pdf/";
    src([paths.baseSrc + "pdf/**/*"])
        .pipe(dest(outpdf));

    const out = paths.baseDist + "locales/";
    return src([paths.baseSrc + "locales/**/*"])
        .pipe(dest(out));
};

const fonts = function () {
    const out = paths.baseDist + "fonts/";
    return src([paths.baseSrc + "fonts/**/*"])
        .pipe(newer(out))
        .pipe(dest(out));
};

const images = function () {
    var out = paths.baseDist + "img";
    return src(paths.baseSrc + "img/**/*")
        .pipe(dest(out));
};

const javascript = function () {
    const out = paths.baseDist + "js/";

    // copying and minifying all other js
    return src(paths.baseSrc + "js/**/*.js")
        .pipe(uglify())
        .pipe(dest(out));
};

const scss = function () {
    const out = paths.baseDist + "css/";

    src(paths.baseSrc + "scss/**/*.scss")
        .pipe(sourcemaps.init())
        .pipe(sass.sync().on('error', sass.logError)) // scss to css
        .pipe(
            autoprefixer({
                overrideBrowserslist: ["last 2 versions"],
            })
        )
        .pipe(dest(out))
        .pipe(CleanCSS())
        .pipe(rename({ suffix: ".min" }))
        .pipe(sourcemaps.write("./")) // source maps
        .pipe(dest(out));

    // generate rtl
    return src(paths.baseSrc + "scss/**/*.scss")
        .pipe(sourcemaps.init())
        .pipe(sass.sync().on('error', sass.logError)) // scss to css
        .pipe(
            autoprefixer({
                overrideBrowserslist: ["last 2 versions"],
            })
        )
        .pipe(rtlcss())
        .pipe(rename({ suffix: "-rtl" }))
        .pipe(dest(out))
        .pipe(CleanCSS())
        .pipe(rename({ suffix: ".min" }))
        .pipe(sourcemaps.write("./")) // source maps
        .pipe(dest(out));
};



// live browser loading
const initBrowserSync = function (done) {
    const startPath = "/index.html";
    browsersync.init({
        startPath: startPath,
        server: {
            baseDir: paths.baseDist,
            middleware: [
                function (req, res, next) {
                    req.method = "GET";
                    next();
                },
            ],
        },
    });
    done();
}

const reloadBrowserSync = function (done) {
    browsersync.reload();
    done();
}

function watchFiles() {
    watch(paths.baseSrc + "**/*.html", series(html, reloadBrowserSync));
    watch(paths.baseSrc + "locales/**/*", series(locales, reloadBrowserSync));
    watch(paths.baseSrc + "fonts/**/*", series(fonts, reloadBrowserSync));
    watch(paths.baseSrc + "img/**/*", series(images, reloadBrowserSync));
    watch(paths.baseSrc + "js/**/*", series(javascript, reloadBrowserSync));
    watch(paths.baseSrc + "scss/**/*.scss", series(scss, reloadBrowserSync));
}

// Production Tasks
exports.default = series(
    html,
    plugins,
    parallel(locales, fonts, images, javascript, scss),
    parallel(watchFiles, initBrowserSync)
);

// Build Tasks
exports.build = series(
    clean,
    html,
    plugins,
    parallel(locales, fonts, images, javascript, scss)
);