// Syntax roles -> TextMate tokenColors and semanticTokenColors. One table for every theme; colors come from tokens.
// Scopes cover JS, TS, JSX/TSX, HTML, CSS/SCSS, JSON, Markdown, Python, Go, Rust, Java, C/C++, C#, PHP, Ruby, shell,
// YAML, TOML, SQL and Dockerfile. More specific scopes come later in the list so they win.

export const SCOPES = [
  ['variable', ['variable', 'variable.other', 'variable.other.readwrite', 'meta.definition.variable.name', 'support.variable', 'variable.other.normal.shell',
    'variable.other.php', 'variable.other.global', 'variable.other.local', 'entity.name.variable', 'variable.other.alias.yaml', 'variable.css', 'variable.scss',
    'variable.other.less', 'string.unquoted.argument.shell', 'meta.jsx.children', 'source.dockerfile']],
  ['punctuation', ['punctuation', 'meta.brace', 'punctuation.separator', 'punctuation.terminator', 'punctuation.accessor', 'punctuation.definition.block',
    'punctuation.section', 'punctuation.definition.parameters', 'punctuation.definition.array', 'punctuation.definition.dictionary',
    'punctuation.definition.tag', 'punctuation.definition.list.begin.markdown', 'meta.tag.sgml', 'punctuation.separator.key-value']],
  ['operator', ['keyword.operator', 'keyword.operator.assignment', 'keyword.operator.arithmetic', 'keyword.operator.comparison', 'keyword.operator.logical',
    'keyword.operator.relational', 'keyword.operator.bitwise', 'keyword.operator.ternary', 'keyword.operator.spread', 'keyword.operator.type',
    'keyword.operator.optional', 'keyword.operator.arrow', 'storage.type.function.arrow', 'punctuation.separator.namespace', 'keyword.operator.namespace',
    'punctuation.definition.variable.shell', 'punctuation.definition.variable.php', 'keyword.operator.pipe.shell', 'keyword.operator.redirect.shell']],
  ['keyword', ['keyword', 'keyword.other', 'keyword.operator.new', 'keyword.operator.expression', 'keyword.operator.word', 'keyword.operator.logical.python',
    'keyword.operator.sizeof', 'keyword.operator.instanceof', 'keyword.operator.typeof', 'keyword.operator.delete', 'keyword.operator.in',
    'keyword.other.special-method.dockerfile', 'keyword.other.DML.sql', 'keyword.other.DDL.sql', 'keyword.other.sql', 'keyword.other.create.sql',
    'keyword.control.at-rule', 'keyword.control.at-rule.css', 'keyword.other.important.css', 'entity.other.attribute-name.pseudo-class',
    'entity.other.attribute-name.pseudo-element', 'keyword.other.unit.suffix', 'keyword.other.fn.rust', 'keyword.other.rust', 'keyword.other.using',
    'keyword.other.package', 'keyword.other.import', 'keyword.other.var', 'keyword.other.let', 'keyword.other.const', 'keyword.declaration']],
  ['control', ['keyword.control', 'keyword.control.flow', 'keyword.control.conditional', 'keyword.control.loop', 'keyword.control.import', 'keyword.control.export',
    'keyword.control.from', 'keyword.control.return', 'keyword.control.trycatch', 'keyword.control.exception', 'keyword.control.switch', 'keyword.control.default',
    'keyword.control.directive', 'keyword.control.go', 'keyword.control.yield', 'keyword.control.await', 'keyword.control.as', 'keyword.control.with',
    'keyword.control.def.ruby', 'keyword.control.class.ruby', 'keyword.control.module.ruby', 'keyword.control.start-block.ruby']],
  ['storage', ['storage', 'storage.type', 'storage.modifier', 'storage.type.function', 'storage.type.class', 'storage.type.interface', 'storage.type.enum',
    'storage.type.struct', 'storage.type.namespace', 'storage.type.type', 'storage.type.property', 'storage.modifier.async', 'storage.modifier.mut',
    'storage.type.function.python', 'storage.type.class.python', 'keyword.function', 'storage.type.rust', 'storage.modifier.lifetime',
    'storage.type.var', 'storage.type.const', 'storage.type.let', 'storage.type.def', 'keyword.other.struct', 'keyword.other.interface', 'keyword.type']],
  ['string', ['string', 'string.quoted', 'string.template', 'string.unquoted', 'string.interpolated', 'string.quoted.docstring', 'punctuation.definition.string',
    'markup.inline.raw', 'markup.inline.raw.string.markdown', 'markup.fenced_code.block.markdown punctuation', 'string.unquoted.plain.out.yaml',
    'string.unquoted.plain.in.yaml', 'string.quoted.single.sql', 'meta.attribute-selector', 'string.unquoted.heredoc', 'constant.other.symbol.hashkey.ruby']],
  ['escape', ['constant.character', 'constant.character.escape', 'constant.character.format', 'constant.other.placeholder', 'punctuation.definition.template-expression',
    'punctuation.section.embedded', 'punctuation.section.interpolation', 'meta.embedded.line punctuation', 'string.interpolated punctuation.definition.interpolation',
    'constant.character.entity.html', 'constant.character.escape.backslash', 'punctuation.definition.interpolation']],
  ['regexp', ['string.regexp', 'constant.regexp', 'string.regexp punctuation.definition.string', 'keyword.operator.quantifier.regexp', 'keyword.control.anchor.regexp',
    'constant.other.character-class.regexp', 'punctuation.definition.group.regexp', 'punctuation.definition.character-class.regexp']],
  ['number', ['constant.numeric', 'constant.numeric.integer', 'constant.numeric.float', 'constant.numeric.hex', 'constant.numeric.decimal', 'keyword.other.unit',
    'constant.numeric.line-number.find-in-files', 'constant.numeric.sql', 'constant.other.color.rgb-value', 'constant.other.rgb-value']],
  ['constant', ['constant', 'constant.language', 'constant.language.boolean', 'constant.language.null', 'constant.language.undefined', 'constant.language.nil',
    'constant.other', 'constant.other.caps', 'variable.other.constant', 'variable.other.enummember', 'constant.other.enum', 'support.constant',
    'support.constant.property-value.css', 'support.constant.color', 'support.constant.font-name', 'constant.other.symbol.ruby', 'constant.language.boolean.yaml',
    'constant.language.null.yaml', 'constant.other.boolean.toml', 'constant.other.datetime.toml', 'constant.other.key.ruby']],
  ['builtin', ['variable.language', 'variable.language.this', 'variable.language.self', 'variable.language.super', 'variable.parameter.function.language.special.self.python',
    'variable.parameter.function.language.special.cls.python', 'support.variable.magic.python', 'variable.language.special.self.rust', 'variable.other.object.this',
    'support.type.primitive', 'storage.type.primitive', 'storage.type.built-in', 'storage.type.builtin', 'support.type.builtin', 'storage.type.numeric.go',
    'storage.type.string.go', 'storage.type.boolean.go', 'storage.type.byte.go', 'storage.type.error.go', 'storage.type.core.rust', 'storage.type.cs',
    'keyword.type.cs', 'storage.type.primitive.java', 'support.type.python', 'support.type.sys-types', 'storage.type.sql', 'support.function.builtin.shell']],
  ['function', ['entity.name.function', 'support.function', 'meta.function-call entity.name.function', 'meta.function-call.generic.python', 'variable.function',
    'support.function.magic.python', 'support.function.builtin.python', 'support.function.misc.css', 'support.function.transform.css', 'support.function.go',
    'entity.name.function.macro.rust', 'support.function.construct.php', 'entity.name.function.preprocessor', 'entity.name.command.shell', 'support.function.kernel.ruby',
    'meta.function-call.php', 'entity.name.function.call', 'support.function.sql', 'support.function.aggregate.sql']],
  ['method', ['entity.name.function.member', 'entity.name.function.method', 'meta.method-call entity.name.function', 'meta.method.declaration entity.name.function',
    'entity.name.method', 'support.function.dom', 'support.function.console']],
  ['type', ['entity.name.type', 'support.type', 'entity.name.type.alias', 'entity.name.type.parameter', 'entity.name.type.enum', 'entity.name.enum', 'entity.name.struct',
    'entity.name.type.struct', 'entity.name.union', 'entity.name.trait', 'entity.name.type.trait', 'meta.type.annotation entity.name.type', 'entity.name.type.go',
    'entity.name.type.rust', 'entity.name.type.lifetime', 'entity.other.attribute-name.table.toml', 'entity.name.type.class.java', 'support.class.component',
    'support.class.component.jsx', 'support.class.component.tsx', 'entity.name.type.instance', 'meta.return-type entity.name.type']],
  ['class', ['entity.name.class', 'entity.name.type.class', 'support.class', 'entity.other.inherited-class', 'entity.name.type.object', 'entity.name.class.php',
    'support.class.builtin', 'entity.name.type.class.ruby', 'variable.other.constant.ruby']],
  ['interface', ['entity.name.interface', 'entity.name.type.interface']],
  ['namespace', ['entity.name.namespace', 'entity.name.type.namespace', 'entity.name.type.module', 'entity.name.module', 'entity.name.package', 'entity.name.package.go',
    'entity.name.type.package.java', 'support.other.namespace.php', 'entity.name.namespace.cs', 'entity.name.scope-resolution', 'storage.modifier.import.java',
    'storage.modifier.package.java', 'entity.name.module.rust']],
  ['parameter', ['variable.parameter', 'meta.parameter', 'variable.parameter.function', 'meta.function.parameters variable', 'variable.other.positional.shell',
    'variable.other.special.shell', 'variable.parameter.url']],
  ['property', ['variable.other.property', 'variable.other.object.property', 'variable.other.member', 'support.variable.property', 'meta.object-literal.key',
    'meta.object.member', 'support.type.property-name', 'support.type.property-name.json', 'support.type.property-name.css', 'support.type.vendored.property-name',
    'support.type.property-name.toml', 'entity.name.tag.yaml', 'meta.mapping.key.yaml', 'variable.other.readwrite.instance.ruby', 'variable.other.readwrite.class.ruby',
    'entity.name.variable.field', 'variable.other.field', 'meta.definition.property variable', 'keyword.key.toml', 'support.variable.property.dom']],
  ['tag', ['entity.name.tag', 'entity.name.tag.html', 'entity.name.tag.css', 'entity.name.tag.scss', 'meta.tag entity.name.tag', 'entity.name.tag.reference',
    'entity.name.tag.xml']],
  ['attribute', ['entity.other.attribute-name', 'entity.other.attribute-name.html', 'entity.other.attribute-name.jsx', 'entity.other.attribute-name.tsx',
    'entity.other.attribute-name.class.css', 'entity.other.attribute-name.id.css', 'entity.other.attribute-name.class', 'entity.other.attribute-name.id']],
  ['decorator', ['meta.decorator', 'punctuation.decorator', 'entity.name.function.decorator', 'meta.annotation', 'storage.type.annotation', 'punctuation.definition.annotation',
    'meta.attribute.rust', 'punctuation.definition.attribute.rust', 'entity.name.function.attribute', 'meta.preprocessor', 'keyword.control.directive.include',
    'punctuation.definition.directive', 'entity.other.attribute.cs', 'keyword.other.attribute']],
  ['label', ['entity.name.label', 'punctuation.definition.label', 'entity.name.type.lifetime.rust', 'punctuation.definition.anchor.yaml', 'entity.name.type.anchor.yaml']],
  ['heading', ['markup.heading', 'entity.name.section', 'markup.heading entity.name', 'markup.heading punctuation.definition.heading', 'markup.heading.setext']],
  ['link', ['markup.underline.link', 'string.other.link', 'string.other.link.title.markdown', 'string.other.link.description.markdown', 'meta.link.inline.markdown',
    'markup.underline.link.image.markdown']],
  ['comment', ['comment', 'punctuation.definition.comment', 'comment.block.documentation', 'comment.line', 'comment.block', 'string.comment', 'markup.quote',
    'meta.embedded.block.markdown comment']],
];

/** Doc-comment tags (@param, @returns) read as keywords inside comments. */
const DOC = ['storage.type.class.jsdoc', 'punctuation.definition.block.tag.jsdoc', 'entity.name.type.instance.jsdoc', 'keyword.other.documentation', 'comment.block.documentation storage.type'];

export function tokenColors(syntax, ui, styles) {
  const font = (role) => styles[role] || '';
  const rules = [];
  for (const [role, scope] of SCOPES) {
    const settings = { foreground: syntax[role] };
    if (font(role)) settings.fontStyle = font(role);
    rules.push({ name: role, scope, settings });
  }
  rules.push(
    { name: 'doc tag', scope: DOC, settings: { foreground: syntax.keyword, fontStyle: font('comment') } },
    { name: 'italic', scope: ['markup.italic', 'emphasis'], settings: { fontStyle: 'italic' } },
    { name: 'bold', scope: ['markup.bold', 'strong', 'markup.heading'], settings: { fontStyle: 'bold' } },
    { name: 'strikethrough', scope: ['markup.strikethrough'], settings: { fontStyle: 'strikethrough' } },
    { name: 'list marker', scope: ['punctuation.definition.list.begin.markdown', 'markup.list.numbered.bullet', 'beginning.punctuation.definition.list.markdown'], settings: { foreground: syntax.keyword } },
    { name: 'inserted', scope: ['markup.inserted', 'meta.diff.header.to-file', 'punctuation.definition.inserted'], settings: { foreground: ui.added } },
    { name: 'deleted', scope: ['markup.deleted', 'meta.diff.header.from-file', 'punctuation.definition.deleted'], settings: { foreground: ui.removed } },
    { name: 'changed', scope: ['markup.changed', 'punctuation.definition.changed'], settings: { foreground: ui.modified } },
    { name: 'diff header', scope: ['meta.diff.range', 'meta.diff.header'], settings: { foreground: syntax.function } },
    { name: 'invalid', scope: ['invalid', 'invalid.illegal'], settings: { foreground: ui.error } },
    { name: 'deprecated', scope: ['invalid.deprecated'], settings: { foreground: ui.fgMuted, fontStyle: 'strikethrough' } },
    { name: 'embedded', scope: ['meta.embedded', 'source.groovy.embedded', 'meta.template.expression'], settings: { foreground: ui.fg } },
  );
  return rules;
}

export function semanticTokenColors(syntax, styles) {
  const c = (role, extra) => (styles[role] || extra ? { foreground: syntax[role], ...(styles[role] ? { fontStyle: styles[role] } : {}), ...extra } : syntax[role]);
  return {
    namespace: c('namespace'), class: c('class'), 'class.defaultLibrary': c('builtin'), enum: c('type'), interface: c('interface'), struct: c('type'),
    typeParameter: c('type'), type: c('type'), 'type.defaultLibrary': c('builtin'), parameter: c('parameter'), variable: c('variable'),
    'variable.readonly': c('constant'), 'variable.defaultLibrary': c('builtin'), 'variable.readonly.defaultLibrary': c('builtin'),
    property: c('property'), 'property.readonly': c('property'), enumMember: c('constant'), event: c('property'), function: c('function'),
    'function.defaultLibrary': c('function'), method: c('method'), macro: c('decorator'), decorator: c('decorator'), label: c('label'),
    comment: c('comment'), string: c('string'), keyword: c('keyword'), number: c('number'), regexp: c('regexp'), operator: c('operator'),
    selfKeyword: c('builtin'), selfParameter: c('builtin'), builtinType: c('builtin'), lifetime: c('label'), formatSpecifier: c('escape'),
    '*.deprecated': { strikethrough: true },
  };
}
