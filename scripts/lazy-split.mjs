#!/usr/bin/env node
/**
 * G3c codemod: splits a game's `src/games/<id>/index.ts` into the listing metadata the island needs at boot (`index.ts`)
 * and its gameplay (`game.ts`, a chunk of its own behind `lazyCreate`). It follows each top-level declaration's
 * references: what the module literal's other fields need stays in `index.ts`, what `create` needs moves to `game.ts`,
 * and a game where both need the same runtime declaration, or whose file it cannot read safely, is skipped and reported
 * (no hand fixes). Imports of moved names elsewhere are rewritten: a test may import from `game.ts`, a boot file may not,
 * so a name a boot file imports stays in `index.ts`.
 *
 *   node scripts/lazy-split.mjs [--write] [--skip id,id] [id…]     (no ids: every game not yet lazy)
 *
 * Without --write it only reports. Afterwards run `npx prettier --write` on the changed files and `npm run typecheck`:
 * a local name that shadows an import can leave that import unused, which is removed by hand.
 */
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

const ROOT = process.cwd();
const GAMES = path.join(ROOT, 'src/games');
const args = process.argv.slice(2);
const write = args.includes('--write');
const skipArg = args.indexOf('--skip');
const skip = new Set(skipArg >= 0 ? args[skipArg + 1].split(',').filter(Boolean) : []);
const only = args.filter((a, i) => !a.startsWith('--') && (skipArg < 0 || i !== skipArg + 1));

const parse = (file, text) => ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);

/** Whether a node sits in a type position (so an import it names can be `import type`). */
function inType(node) {
  for (let n = node.parent; n; n = n.parent) {
    if (ts.isExpressionWithTypeArguments(n)) {
      const clause = n.parent;
      return !(
        ts.isHeritageClause(clause) &&
        clause.token === ts.SyntaxKind.ExtendsKeyword &&
        ts.isClassLike(clause.parent)
      );
    }
    if (ts.isTypeNode(n)) return true;
    if (ts.isInterfaceDeclaration(n) || ts.isTypeAliasDeclaration(n)) return true;
    if (ts.isStatement(n) || ts.isSourceFile(n)) return false;
  }
  return false;
}

/** Identifier names a node refers to, each with whether it is ever used as a value. */
function refs(node, out = new Map()) {
  const visit = (n) => {
    if (ts.isIdentifier(n)) {
      const p = n.parent;
      const isName =
        (ts.isPropertyAccessExpression(p) && p.name === n) ||
        (ts.isQualifiedName(p) && p.right === n) ||
        ((ts.isPropertyAssignment(p) ||
          ts.isMethodDeclaration(p) ||
          ts.isPropertyDeclaration(p) ||
          ts.isPropertySignature(p) ||
          ts.isMethodSignature(p) ||
          ts.isGetAccessorDeclaration(p) ||
          ts.isSetAccessorDeclaration(p) ||
          ts.isEnumMember(p)) &&
          p.name === n) ||
        (ts.isBindingElement(p) && (p.propertyName === n || p.name === n)) ||
        ((ts.isParameter(p) ||
          ts.isVariableDeclaration(p) ||
          ts.isFunctionDeclaration(p) ||
          ts.isClassDeclaration(p)) &&
          p.name === n &&
          !ts.isSourceFile(p.parent?.parent?.parent ?? p)) ||
        ts.isImportSpecifier(p) ||
        ts.isExportSpecifier(p) ||
        ts.isLabeledStatement(p);
      if (!isName) {
        const value = !inType(n);
        out.set(n.text, (out.get(n.text) ?? false) || value);
      }
    }
    ts.forEachChild(n, visit);
  };
  visit(node);
  return out;
}

const bindingNames = (name, out = []) => {
  if (ts.isIdentifier(name)) out.push(name.text);
  else for (const el of name.elements) if (!ts.isOmittedExpression(el)) bindingNames(el.name, out);
  return out;
};

/** The names a top-level statement declares, and whether it is only a type. */
function declares(st) {
  if (ts.isVariableStatement(st))
    return { names: st.declarationList.declarations.flatMap((d) => bindingNames(d.name)), type: false };
  if (ts.isFunctionDeclaration(st) || ts.isClassDeclaration(st) || ts.isEnumDeclaration(st))
    return { names: st.name ? [st.name.text] : [], type: false };
  if (ts.isInterfaceDeclaration(st) || ts.isTypeAliasDeclaration(st))
    return { names: [st.name.text], type: true };
  return undefined;
}

const isExported = (st) => !!ts.getModifiers?.(st)?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword);

/** Every file under src and scripts that imports from a game folder, for rewriting imports of moved names. */
function allSources() {
  const out = [];
  const walk = (dir) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      if (e.name === 'node_modules' || e.name.startsWith('.')) continue;
      const p = path.join(dir, e.name);
      if (e.isDirectory()) walk(p);
      else if (/\.(ts|mjs)$/.test(e.name) && !e.name.endsWith('.d.ts')) out.push(p);
    }
  };
  walk(path.join(ROOT, 'src'));
  return out;
}
const SOURCES = allSources();
const TEXT = new Map(SOURCES.map((f) => [f, fs.readFileSync(f, 'utf8')]));

/** Every relative import in src, parsed once: [{ file, st, spec, target, names, test, sf }]. */
const IMPORTS = [];
for (const file of SOURCES) {
  const text = TEXT.get(file);
  if (!/from '\.\.?\//.test(text)) continue;
  const sf = parse(file, text);
  for (const st of sf.statements) {
    if (!ts.isImportDeclaration(st) && !(ts.isExportDeclaration(st) && st.moduleSpecifier)) continue;
    const spec = st.moduleSpecifier.text;
    if (!spec.startsWith('.')) continue;
    const target = path.resolve(path.dirname(file), spec.replace(/\.ts$/, ''));
    const names = [];
    const clause = ts.isImportDeclaration(st) ? st.importClause : undefined;
    if (clause?.namedBindings && ts.isNamespaceImport(clause.namedBindings)) names.push('*');
    else if (clause?.namedBindings)
      for (const el of clause.namedBindings.elements) names.push((el.propertyName ?? el.name).text);
    else if (ts.isExportDeclaration(st)) names.push('*');
    IMPORTS.push({ file, st, spec, target, names, test: /\.test\.ts$/.test(file), sf });
  }
}

/** Imports of a game's index from other files. */
const importersOf = (indexFile) => {
  const dir = path.dirname(indexFile);
  return IMPORTS.filter(
    (i) => i.file !== indexFile && (i.target === dir || i.target === path.join(dir, 'index')),
  );
};

function splitGame(id) {
  const dir = path.join(GAMES, id);
  const indexFile = path.join(dir, 'index.ts');
  if (!fs.existsSync(indexFile)) return { skip: 'no index.ts' };
  if (fs.existsSync(path.join(dir, 'game.ts'))) return { skip: 'game.ts exists' };
  const text = fs.readFileSync(indexFile, 'utf8');
  if (text.includes('lazyCreate')) return { skip: 'already lazy' };
  const sf = parse(indexFile, text);

  const imports = [];
  const decls = []; // { st, names, type, exported }
  let modDecl;
  let modLiteral;
  for (const st of sf.statements) {
    if (ts.isImportDeclaration(st)) {
      if (!st.importClause) return { skip: 'side-effect import' };
      imports.push(st);
      continue;
    }
    const d = declares(st);
    if (!d) return { skip: `top-level ${ts.SyntaxKind[st.kind]}` };
    if (ts.isVariableStatement(st)) {
      for (const v of st.declarationList.declarations) {
        if (
          v.type &&
          /\bGameModule\b/.test(v.type.getText(sf)) &&
          v.initializer &&
          ts.isObjectLiteralExpression(v.initializer)
        ) {
          if (modDecl) return { skip: 'two game modules' };
          if (st.declarationList.declarations.length !== 1) return { skip: 'module shares a declaration' };
          modDecl = st;
          modLiteral = v.initializer;
        }
      }
    }
    if (st !== modDecl) decls.push({ st, ...d, exported: isExported(st) });
  }
  if (!modLiteral) return { skip: 'no `GameModule` object literal' };
  const createProp = modLiteral.properties.find((p) => p.name && p.name.getText(sf) === 'create');
  if (!createProp) return { skip: 'no create' };
  if (modLiteral.properties.some((p) => ts.isSpreadAssignment(p))) return { skip: 'spread in module' };
  let createExpr;
  if (ts.isPropertyAssignment(createProp)) createExpr = createProp.initializer.getText(sf);
  else if (ts.isMethodDeclaration(createProp)) {
    let usesThis = false;
    const v = (n) => {
      if (n.kind === ts.SyntaxKind.ThisKeyword) usesThis = true;
      ts.forEachChild(n, v);
    };
    v(createProp.body);
    if (usesThis) return { skip: 'create uses this' };
    createExpr = `(${createProp.parameters.map((p) => p.getText(sf)).join(', ')}) => ${createProp.body.getText(sf)}`;
  } else return { skip: 'create is not a property or method' };

  const byName = new Map();
  for (const d of decls) for (const n of d.names) byName.set(n, d);
  const closure = (roots) => {
    const seen = new Set();
    const stack = [...roots];
    while (stack.length) {
      const name = stack.pop();
      const d = byName.get(name);
      if (!d || seen.has(d)) continue;
      seen.add(d);
      for (const r of refs(d.st).keys()) stack.push(r);
    }
    return seen;
  };

  const importers = importersOf(indexFile);
  const modName = modDecl.declarationList.declarations[0].name.text;
  const bootNames = new Set();
  const testNames = new Set();
  for (const imp of importers) {
    if (imp.names.includes('*')) return { skip: `namespace import in ${path.relative(ROOT, imp.file)}` };
    for (const n of imp.names) if (n !== modName) (imp.test ? testNames : bootNames).add(n);
  }

  const metaRefs = new Map();
  for (const p of modLiteral.properties) if (p !== createProp) refs(p, metaRefs);
  const M = closure([...metaRefs.keys(), ...bootNames]);
  const G = closure([...refs(createProp).keys()]);
  // What both halves need (art the icon and the round both draw) goes to common.ts, which both import.
  const shared = new Set([...M].filter((d) => G.has(d)));

  // A declaration needed by neither (exported for tests only) goes with gameplay if its closure touches gameplay.
  const place = new Map();
  for (const d of decls) {
    if (shared.has(d)) place.set(d, 'common');
    else if (G.has(d)) place.set(d, 'game');
    else if (M.has(d)) place.set(d, 'index');
  }
  for (const d of decls) {
    if (place.has(d)) continue;
    const c = closure(d.names);
    const touchesGame = [...c].some((x) => G.has(x));
    const touchesMeta = [...c].some((x) => M.has(x) && !shared.has(x) && !x.type);
    if (touchesGame && touchesMeta) return { skip: `test-only ${d.names.join(', ')} needs both halves` };
    place.set(d, touchesGame ? 'game' : 'index');
  }
  // Rest of a non-gameplay helper's closure follows it.
  for (const d of decls)
    if (place.get(d) === 'index')
      for (const x of closure(d.names))
        if (place.get(x) === 'game' && !x.type)
          return { skip: `index helper ${d.names.join(', ')} needs gameplay ${x.names.join(', ')}` };

  const gameDecls = decls.filter((d) => place.get(d) === 'game');
  const indexDecls = decls.filter((d) => place.get(d) === 'index');
  const commonDecls = decls.filter((d) => place.get(d) === 'common');
  const commonNames = commonDecls.flatMap((d) => d.names);
  // Types the index side needs from gameplay: exported from game.ts, imported as types.
  const indexBody = [...indexDecls.map((d) => d.st), modDecl];
  const indexRefs = new Map();
  for (const st of indexDecls) refs(st.st, indexRefs);
  for (const p of modLiteral.properties) if (p !== createProp) refs(p, indexRefs);
  refs(modDecl.declarationList.declarations[0].type, indexRefs);
  const typeFromGame = gameDecls.filter((d) => d.names.some((n) => indexRefs.has(n)));
  for (const d of typeFromGame)
    if (!d.type) return { skip: `index needs gameplay value ${d.names.join(', ')}` };

  const full = (st) => text.slice(st.getFullStart(), st.getEnd());
  const leading = (st) => text.slice(st.getFullStart(), st.getStart(sf));
  const exportText = (st) =>
    isExported(st) ? full(st) : leading(st) + 'export ' + text.slice(st.getStart(sf), st.getEnd());

  // index.ts: its declarations and the module, with create handed to lazyCreate.
  const createStart = createProp.getStart(sf);
  const createEnd = createProp.getEnd();
  const modText =
    text.slice(modDecl.getFullStart(), createStart) +
    `create: lazyCreate('${id}', () => import('./game'))` +
    text.slice(createEnd, modDecl.getEnd());
  let indexOut = indexBody.map((st) => (st === modDecl ? modText : full(st))).join('');
  let gameOut =
    gameDecls.map((d) => (typeFromGame.includes(d) ? exportText(d.st) : full(d.st))).join('') +
    `\n\n/** The game itself, loaded when a round opens (\`lazyCreate\` in \`index.ts\`). */\nexport const create: GameModule['create'] = ${createExpr};\n`;

  const importsFor = (body, extra) => {
    const used = refs(parse('x.ts', body));
    const lines = [];
    for (const imp of imports) {
      const clause = imp.importClause;
      const spec = imp.moduleSpecifier.getText(sf);
      const typeOnly = clause.isTypeOnly;
      const parts = [];
      let def = '';
      if (clause.name && used.has(clause.name.text)) def = clause.name.text;
      if (clause.namedBindings && ts.isNamespaceImport(clause.namedBindings)) {
        const n = clause.namedBindings.name.text;
        if (used.has(n)) lines.push(`import ${typeOnly ? 'type ' : ''}* as ${n} from ${spec};`);
        continue;
      }
      for (const el of clause.namedBindings?.elements ?? []) {
        const local = el.name.text;
        if (!used.has(local)) continue;
        const asType = typeOnly || el.isTypeOnly || !used.get(local);
        const t = el.getText(sf).replace(/^type\s+/, '');
        parts.push(!typeOnly && asType ? `type ${t}` : t);
      }
      if (!def && !parts.length) continue;
      const allType = !typeOnly && parts.length && !def && parts.every((p) => p.startsWith('type '));
      const named = parts.length
        ? `{ ${allType ? parts.map((p) => p.slice(5)).join(', ') : parts.join(', ')} }`
        : '';
      lines.push(
        `import ${typeOnly || allType ? 'type ' : ''}${[def, named].filter(Boolean).join(', ')} from ${spec};`,
      );
    }
    return [...lines, ...extra].join('\n');
  };
  const typeNames = typeFromGame.flatMap((d) => d.names);
  /** The import of common.ts a file needs, each name a type import where it is only used as a type. */
  const fromCommon = (body) => {
    const used = refs(parse('x.ts', body));
    const names = commonNames.filter((n) => used.has(n));
    if (!names.length) return [];
    const values = names.filter((n) => used.get(n) && !commonDecls.find((d) => d.names.includes(n)).type);
    const list = names.map((n) => (values.includes(n) ? n : `type ${n}`));
    return values.length
      ? [`import { ${list.join(', ')} } from './common';`]
      : [`import type { ${names.join(', ')} } from './common';`];
  };
  const indexImports = importsFor(indexOut, [
    `import { lazyCreate } from '../lazy';`,
    ...fromCommon(indexOut),
    ...(typeNames.length ? [`import type { ${typeNames.join(', ')} } from './game';`] : []),
  ]);
  const gameUsesModule = refs(parse('x.ts', gameOut)).has('GameModule');
  let gameImports = importsFor(gameOut, fromCommon(gameOut));
  if (gameUsesModule && !/\bGameModule\b/.test(gameImports))
    gameImports += `\nimport type { GameModule } from '../types';`;

  indexOut = indexImports + '\n' + indexOut.replace(/^\s*\n/, '\n') + '\n';
  let commonOut;
  if (commonDecls.length) {
    if (fs.existsSync(path.join(dir, 'common.ts'))) return { skip: 'common.ts exists' };
    const body =
      `\n// What both the listing (\`index.ts\`) and the gameplay (\`game.ts\`) draw or read, so neither imports the other.\n` +
      commonDecls.map((d) => exportText(d.st)).join('');
    commonOut = importsFor(body, []) + '\n' + body + '\n';
  }
  gameOut = gameImports + '\n' + gameOut.replace(/^\s*\n/, '\n');

  // Imports of moved names: tests go to ./game; a boot importer of a moved name was a root, so none remain.
  const moved = new Map([
    ...gameDecls.flatMap((d) => d.names.map((n) => [n, 'game'])),
    ...commonNames.map((n) => [n, 'common']),
  ]);
  const rewrites = [];
  for (const imp of importers) {
    const movedHere = imp.names.filter((n) => moved.has(n));
    if (!movedHere.length) continue;
    const gameplay = movedHere.filter((n) => moved.get(n) === 'game');
    if (!imp.test && gameplay.length)
      return { skip: `${path.relative(ROOT, imp.file)} imports gameplay ${gameplay.join(', ')}` };
    if (ts.isExportDeclaration(imp.st)) return { skip: `re-export in ${path.relative(ROOT, imp.file)}` };
    rewrites.push(imp);
  }
  return { indexOut, gameOut, commonOut, rewrites, moved, dir };
}

/** Splits one import declaration: each moved name comes from the file it moved to, the rest from where they did. */
function rewriteImport(imp, moved) {
  const st = imp.st;
  const clause = st.importClause;
  const groups = new Map([['', []]]);
  for (const el of clause.namedBindings.elements) {
    const to = moved.get((el.propertyName ?? el.name).text) ?? '';
    if (!groups.has(to)) groups.set(to, []);
    groups.get(to).push(el.getText(imp.sf));
  }
  const base = imp.spec.replace(/\/index(\.ts)?$/, '').replace(/\/$/, '');
  const kind = clause.isTypeOnly ? 'import type' : 'import';
  const lines = [];
  for (const [to, names] of groups) {
    const def = to === '' ? clause.name?.text : undefined;
    if (!names.length && !def) continue;
    const spec = to === '' ? imp.spec : `${base}/${to}`;
    lines.push(
      `${kind} ${[def, names.length ? `{ ${names.join(', ')} }` : ''].filter(Boolean).join(', ')} from '${spec}';`,
    );
  }
  return { start: st.getStart(imp.sf), end: st.getEnd(), text: lines.join('\n') };
}

const ids = only.length
  ? only
  : fs.readdirSync(GAMES).filter((d) => fs.existsSync(path.join(GAMES, d, 'index.ts')));
const done = [];
const skipped = [];
const edits = new Map();
for (const id of ids) {
  if (skip.has(id)) {
    skipped.push([id, 'in flight elsewhere']);
    continue;
  }
  let r;
  try {
    r = splitGame(id);
  } catch (err) {
    r = { skip: `error: ${err.message}` };
  }
  if (r.skip) {
    if (r.skip !== 'already lazy') skipped.push([id, r.skip]);
    continue;
  }
  done.push(id);
  if (!write) continue;
  fs.writeFileSync(path.join(r.dir, 'index.ts'), r.indexOut);
  fs.writeFileSync(path.join(r.dir, 'game.ts'), r.gameOut);
  if (r.commonOut) fs.writeFileSync(path.join(r.dir, 'common.ts'), r.commonOut);
  for (const imp of r.rewrites) {
    const list = edits.get(imp.file) ?? [];
    if (!list.some((x) => x.target === r.dir)) list.push({ target: r.dir, moved: r.moved });
    edits.set(imp.file, list);
  }
}
// Rewrites run on each importer's text as it is now, so an importer split in this same run keeps them.
// An importer that was itself split this run holds its imports in game.ts and common.ts as well.
for (const [file, list] of [...edits]) {
  if (path.basename(file) !== 'index.ts') continue;
  for (const sib of ['game.ts', 'common.ts']) {
    const f = path.join(path.dirname(file), sib);
    if (fs.existsSync(f) && !edits.has(f)) edits.set(f, list);
  }
}
for (const [file, list] of edits) {
  let text = fs.readFileSync(file, 'utf8');
  for (const { target, moved } of list) {
    const sf = parse(file, text);
    const hits = [];
    for (const st of sf.statements) {
      if (!ts.isImportDeclaration(st) || !st.importClause?.namedBindings) continue;
      const spec = st.moduleSpecifier.text;
      if (!spec.startsWith('.')) continue;
      const to = path.resolve(path.dirname(file), spec.replace(/\.ts$/, ''));
      if (to !== target && to !== path.join(target, 'index')) continue;
      hits.push(rewriteImport({ st, sf, spec }, moved));
    }
    for (const e of hits.sort((a, b) => b.start - a.start))
      text = text.slice(0, e.start) + e.text + text.slice(e.end);
  }
  fs.writeFileSync(file, text);
}
console.log(`split ${done.length}: ${done.join(' ')}`);
console.log(`skipped ${skipped.length}:`);
for (const [id, why] of skipped) console.log(`  ${id}: ${why}`);
