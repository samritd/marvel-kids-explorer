#!/usr/bin/env node
/**
 * Zero-dependency bundler that builds a single standalone HTML file
 * (`marvel_universe_explorer.html`) usable directly over `file://`
 * or `http(s)://` without needing a local server.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ENTRY_HTML = path.join(__dirname, 'index.html');
const TAILWIND_CSS_FILE = path.join(__dirname, 'css', 'tailwind.generated.css');
const CSS_FILE = path.join(__dirname, 'css', 'styles.css');
const OUTPUT_HTML = path.join(__dirname, 'marvel_universe_explorer.html');

const MODULE_PATHS = [
    'js/data/heroes.js',
    'js/data/movies.js',
    'js/data/stones.js',
    'js/data/encyclopedia.js',
    'js/data/media.js',
    'js/services/portraits.js',
    'js/components/portraitModal.js',
    'js/components/videoPlayer.js',
    'js/components/mapTab.js',
    'js/components/moviesTab.js',
    'js/components/secretsTab.js',
    'js/components/encyclopediaTab.js',
    'js/main.js'
];

function resolveModuleId(fromModuleId, specifier) {
    const fromDir = path.posix.dirname(fromModuleId);
    const resolved = path.posix.normalize(path.posix.join(fromDir, specifier));
    if (!MODULE_PATHS.includes(resolved)) {
        throw new Error(`Unregistered module import "${specifier}" from "${fromModuleId}" -> "${resolved}"`);
    }
    return resolved;
}

/**
 * Transforms an ES module with named imports/exports into a scoped CJS factory body.
 */
function transformEsmToCjs(moduleId, source) {
    const exportedNames = [];
    let code = source;

    // 1. Transform `import { A, B as C } from './rel.js';`
    code = code.replace(
        /^\s*import\s*\{([^}]+)\}\s*from\s*['"]([^'"]+)['"]\s*;?\s*$/gm,
        (_, rawSpecs, specifier) => {
            const targetId = resolveModuleId(moduleId, specifier);
            const bindings = rawSpecs
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean)
                .map((s) => {
                    const asMatch = s.match(/^(\w+)\s+as\s+(\w+)$/);
                    return asMatch ? `${asMatch[1]}: ${asMatch[2]}` : s;
                })
                .join(', ');
            return `const { ${bindings} } = __require(${JSON.stringify(targetId)});`;
        }
    );

    // 2. Transform `export async function name(`
    code = code.replace(
        /^\s*export\s+async\s+function\s+(\w+)\s*\(/gm,
        (_, name) => {
            exportedNames.push(name);
            return `async function ${name}(`;
        }
    );

    // 3. Transform `export function name(`
    code = code.replace(
        /^\s*export\s+function\s+(\w+)\s*\(/gm,
        (_, name) => {
            exportedNames.push(name);
            return `function ${name}(`;
        }
    );

    // 4. Transform `export const|let|var name =`
    code = code.replace(
        /^\s*export\s+(const|let|var)\s+(\w+)\b/gm,
        (_, kind, name) => {
            exportedNames.push(name);
            return `${kind} ${name}`;
        }
    );

    // Append export bindings at end of module factory
    if (exportedNames.length > 0) {
        const exportLines = exportedNames.map((n) => `exports.${n} = ${n};`).join('\n');
        code = `${code}\n\n${exportLines}\n`;
    }

    return code;
}

function buildBundleJs() {
    const factories = MODULE_PATHS.map((modId) => {
        const absPath = path.join(__dirname, ...modId.split('/'));
        const src = fs.readFileSync(absPath, 'utf8');
        const transformed = transformEsmToCjs(modId, src);
        return `  __modules[${JSON.stringify(modId)}] = function (exports, __require, module) {\n${transformed}\n  };`;
    });

    const bundle = [
        '(function () {',
        "  'use strict';",
        '  const __modules = Object.create(null);',
        '  const __cache = Object.create(null);',
        '  function __require(id) {',
        '    if (__cache[id]) return __cache[id].exports;',
        '    const factory = __modules[id];',
        '    if (!factory) throw new Error("Module not found: " + id);',
        '    const module = { exports: {} };',
        '    __cache[id] = module;',
        '    factory(module.exports, __require, module);',
        '    return module.exports;',
        '  }',
        '',
        factories.join('\n\n'),
        '',
        '  __require("js/main.js");',
        '})();'
    ].join('\n');

    // Escape closing script tags so inline <script> never terminates prematurely
    return bundle.replace(/<\/script>/gi, '<\\/script>');
}

function main() {
    const htmlTemplate = fs.readFileSync(ENTRY_HTML, 'utf8');
    const tailwindCssText = fs.readFileSync(TAILWIND_CSS_FILE, 'utf8');
    const cssText = fs.readFileSync(CSS_FILE, 'utf8');
    const bundleJs = buildBundleJs();

    const tailwindLinkRe = /<link\s+rel=["']stylesheet["']\s+href=["']\.\/css\/tailwind\.generated\.css["']\s*\/?>/i;
    const cssLinkRe = /<link\s+rel=["']stylesheet["']\s+href=["']\.\/css\/styles\.css["']\s*\/?>/i;
    const moduleScriptRe = /<script\s+type=["']module["']\s+src=["']\.\/js\/main\.js["']\s*><\/script>/i;

    if (!tailwindLinkRe.test(htmlTemplate)) {
        throw new Error('Could not locate ./css/tailwind.generated.css link tag in index.html');
    }
    if (!cssLinkRe.test(htmlTemplate)) {
        throw new Error('Could not locate ./css/styles.css link tag in index.html');
    }
    if (!moduleScriptRe.test(htmlTemplate)) {
        throw new Error('Could not locate ./js/main.js module script tag in index.html');
    }

    let standaloneHtml = htmlTemplate
        .replace(tailwindLinkRe, () => `<style>\n${tailwindCssText}\n    </style>`)
        .replace(cssLinkRe, () => `<style>\n${cssText}\n    </style>`)
        .replace(moduleScriptRe, () => `<script>\n${bundleJs}\n    </script>`)
        // Remove relative PWA manifest/icon links that won't exist when copied as a single standalone file
        .replace(/^\s*<link\s+rel=["']manifest["'][^>]*>\r?\n?/gim, '')
        .replace(/^\s*<link\s+rel=["']apple-touch-icon["'][^>]*>\r?\n?/gim, '')
        .replace(/^\s*<link\s+rel=["']icon["'][^>]*>\r?\n?/gim, '');

    fs.writeFileSync(OUTPUT_HTML, standaloneHtml, 'utf8');

    const sizeKb = (Buffer.byteLength(standaloneHtml, 'utf8') / 1024).toFixed(1);
    console.log(`Built ${path.basename(OUTPUT_HTML)} (${sizeKb} KB) from ${MODULE_PATHS.length} JS modules + tailwind.generated.css + styles.css`);
}

main();
