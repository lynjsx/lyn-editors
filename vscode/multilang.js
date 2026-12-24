'use strict';

const cp = require('child_process');
const fs = require('fs');
const path = require('path');
const { guard } = require('./guard');

const VOID_TAGS = new Set([
  'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input',
  'link', 'meta', 'param', 'source', 'track', 'wbr',
]);

const JSX_EVENTS = [
  'onClick', 'onInput', 'onChange', 'onSubmit', 'onKeyDown', 'onKeyUp',
  'onFocus', 'onBlur', 'onMount', 'onDragStart', 'onDragOver', 'onDrop',
];

const SHARED_HOVERS = {
  state: 'Declares reactive component state. Renders its initial value during SSR and compiles fine-grained reactive DOM bindings in the browser.',
  context: 'Declares shared page-wide reactive context synchronized across islands on the same page.',
  live: 'Subscribes reactive component state to realtime server updates over `/_lyn/live` (SSE push with poll fallback).',
  call: 'Declares a reactive fetch/upload/RPC wrapper with loading, status, error, manual run trigger, AbortController race protection, and live 0–100% upload progress.',
  navigate: 'Navigates to another page via SPA swap (`X-Lyn-Navigate: 1`) or updates the URL shallowly without refetching HTML.',
  isAllowed: 'Checks a granular RBAC permission key during SSR and in the browser (`isAllowed("key")`).',
  is_allowed: 'Checks a granular RBAC permission key during SSR and in the browser (`is_allowed("key")`).',
  permission: 'Granular RBAC JSX attribute (`<div permission="key">`): hides/gates this element during SSR and browser hydration when the active user lacks the permission.',
};

/**
 * Registry of all 23 Lyn ecosystem languages supported by the unified extension.
 */
const LANGUAGES = {
  lyn: {
    id: 'lyn',
    name: 'Lyn PHP',
    ext: '.lyn',
    ext2: '.lphp',
    cliName: 'lyn',
    settingKey: 'php',
    siblingRepo: 'phpeir',
    localBins: [['bin', 'lyn']],
    buildArgs: ['build', '.'],
    previewLang: 'php',
    defaultPort: 8080,
    arrowStyle: '(e) => ',
    commentPrefix: '//',
    directives: [
      { label: '#[Route]', insert: "#[Route('/api/${1:items}', method: '${2|GET,POST,PUT,DELETE|}')]", detail: 'Custom page or JSON API route' },
      { label: '#[Admin]', insert: "#[Admin(group: '${1:Dashboard}', type: '${2|table,stats,log,detail,chart,form,action,import,toggle|}', title: '${3:Overview}')]", detail: 'Expose endpoint/RPC in /_lyn/admin' },
      { label: '#[Permission]', insert: "#[Permission('${1:items.manage}', label: '${2:Manage Items}', group: '${3:Items}')]", detail: 'Declare granular RBAC Permission Object' },
      { label: '#[Auth]', insert: "#[Auth(role: '${1:admin}')]", detail: 'Require authenticated user / role' },
      { label: '#[Service]', insert: "#[Service('${1:billing}')]", detail: 'Assign RPC to split microservice' },
      { label: '#[RateLimit]', insert: '#[RateLimit(max: ${1:60}, per: ${2:60})]', detail: 'Rate limit endpoint' },
      { label: '#[Middleware]', insert: "#[Middleware('${1:auth}')]", detail: 'Attach named middleware' },
    ],
  },
  lyng: {
    id: 'lyng',
    name: 'Lyn Go',
    ext: '.lyng',
    ext2: '.lgo',
    cliName: 'lyn',
    settingKey: 'go',
    siblingRepo: 'lyn-go',
    localBins: [['bin', 'lyn']],
    buildArgs: ['build', '.'],
    previewLang: 'go',
    defaultPort: 8080,
    arrowStyle: '(e) => ',
    commentPrefix: '//',
    directivePrefix: '//lyn:',
    directives: [
      { label: 'route', insert: 'route ${1|GET,POST,PUT,DELETE|} /api/${2:items}', detail: 'Custom page or JSON API route' },
      { label: 'admin', insert: 'admin group=${1:Dashboard} type=${2|table,stats,log,detail,chart,form,action,import,toggle|} title="${3:Overview}" order=${4:10}', detail: 'Expose endpoint/RPC in /_lyn/admin' },
      { label: 'permission', insert: 'permission ${1:items.manage} label="${2:Manage Items}" group="${3:Items}"', detail: 'Declare granular RBAC Permission Object' },
      { label: 'service', insert: 'service ${1:billing}', detail: 'Assign RPC to split microservice' },
      { label: 'auth', insert: 'auth ${1:admin}', detail: 'Require authentication/role' },
      { label: 'ratelimit', insert: 'ratelimit ${1:60} ${2:60s}', detail: 'Fixed-window rate limit' },
      { label: 'middleware', insert: 'middleware ${1:MiddlewareName}', detail: 'Attach named middleware' },
    ],
    fnRegex: /\bfunc\s+([A-Za-z_][A-Za-z0-9_]*)\s*\(([^)]*)\)/g,
  },
  lynr: {
    id: 'lynr',
    name: 'Lyn Rails',
    ext: '.lynr',
    ext2: '.lrb',
    cliName: 'lynr',
    settingKey: 'rails',
    siblingRepo: 'lyn-rails',
    localBins: [['exe', 'lynr'], ['bin', 'lynr']],
    buildArgs: ['cache', '.'],
    previewLang: 'ruby',
    defaultPort: 8080,
    arrowStyle: '-> (e) { ',
    commentPrefix: '#',
    directives: [
      { label: 'route', insert: 'route "/api/${1:items}", method: "${2|GET,POST,PUT,DELETE|}"', detail: 'Custom page or JSON API route' },
      { label: 'admin', insert: 'admin group: "${1:Dashboard}", type: Lyn::Admin::${2|TABLE,STATS,LOG,DETAIL,CHART,FORM,ACTION,IMPORT,TOGGLE|}, title: "${3:Overview}", order: ${4:10}', detail: 'Expose endpoint/RPC in /_lyn/admin' },
      { label: 'permission', insert: 'permission "${1:items.manage}", label: "${2:Manage Items}", group: "${3:Items}"', detail: 'Declare granular RBAC Permission Object' },
      { label: 'auth', insert: 'auth role: "${1:admin}"', detail: 'Require authentication/role' },
      { label: 'service', insert: 'service "${1:billing}"', detail: 'Assign RPC to split microservice' },
      { label: 'rate_limit', insert: 'rate_limit max: ${1:60}, per: ${2:60}', detail: 'Rate limit endpoint' },
      { label: 'middleware', insert: 'middleware "${1:auth}"', detail: 'Attach named middleware' },
    ],
    fnRegex: /\bdef\s+([A-Za-z_][A-Za-z0-9_]*[?!]?)(?:\s*\(([^)]*)\))?/g,
  },
  lynp: {
    id: 'lynp',
    name: 'Lyn Perl',
    ext: '.lynp',
    ext2: '.lpl',
    cliName: 'lynp',
    settingKey: 'perl',
    siblingRepo: 'lyn-perl',
    localBins: [['bin', 'lynp']],
    buildArgs: ['cache', '.'],
    previewLang: 'perl',
    defaultPort: 8080,
    arrowStyle: 'sub ($e) { ',
    commentPrefix: '#',
    directives: [
      { label: 'route', insert: "route('/api/${1:items}', method => '${2|GET,POST,PUT,DELETE|}');", detail: 'Custom page or JSON API route' },
      { label: 'admin', insert: "admin(group => '${1:Dashboard}', type => '${2|table,stats,log,detail,chart,form,action,import,toggle|}', title => '${3:Overview}', order => ${4:10});", detail: 'Expose endpoint/RPC in /_lyn/admin' },
      { label: 'permission', insert: "permission('${1:items.manage}', label => '${2:Manage Items}', category => '${3:Items}');", detail: 'Declare granular RBAC Permission Object' },
      { label: 'auth', insert: "auth(role => '${1:admin}');", detail: 'Require authentication/role' },
      { label: 'service', insert: "service('${1:billing}');", detail: 'Assign RPC to split microservice' },
      { label: 'rate_limit', insert: 'rate_limit(max => ${1:60}, per => ${2:60});', detail: 'Rate limit endpoint' },
    ],
    fnRegex: /\bsub\s+([A-Za-z_][A-Za-z0-9_]*)\s*(?:\(([^)]*)\))?/g,
  },
  lynpy: {
    id: 'lynpy',
    name: 'Lyn Python',
    ext: '.lynpy',
    ext2: '.lpy',
    cliName: 'lynpy',
    settingKey: 'python',
    siblingRepo: 'lyn-python',
    localBins: [['bin', 'lynpy']],
    buildArgs: ['cache', '.'],
    previewLang: 'python',
    defaultPort: 8080,
    arrowStyle: 'lambda e: ',
    commentPrefix: '#',
    directivePrefix: '@',
    directives: [
      { label: 'route', insert: 'route("/api/${1:items}", method="${2|GET,POST,PUT,DELETE|}")', detail: 'Custom page or JSON API route' },
      { label: 'admin', insert: 'admin(group="${1:Dashboard}", type="${2|table,stats,log,detail,chart,form,action,import,toggle|}", title="${3:Overview}", order=${4:10})', detail: 'Expose endpoint/RPC in /_lyn/admin' },
      { label: 'permission', insert: 'permission("${1:items.manage}", label="${2:Manage Items}", group="${3:Items}")', detail: 'Declare granular RBAC Permission Object' },
      { label: 'auth', insert: 'auth(role="${1:admin}")', detail: 'Require authentication/role' },
      { label: 'service', insert: 'service("${1:billing}")', detail: 'Assign RPC to split microservice' },
      { label: 'rate_limit', insert: 'rate_limit(max=${1:60}, per=${2:60})', detail: 'Rate limit endpoint' },
      { label: 'middleware', insert: 'middleware("${1:auth}")', detail: 'Attach named middleware' },
    ],
    fnRegex: /\b(?:async\s+)?def\s+([A-Za-z_][A-Za-z0-9_]*)\s*\(([^)]*)\)/g,
  },
  lynj: {
    id: 'lynj',
    name: 'Lyn Java',
    ext: '.lynj',
    ext2: '.ljava',
    cliName: 'lynj',
    settingKey: 'java',
    siblingRepo: 'lyn-java',
    localBins: [['bin', 'lynj']],
    buildArgs: ['cache', '.'],
    previewLang: 'java',
    defaultPort: 8084,
    arrowStyle: '(e) -> ',
    commentPrefix: '//',
    directivePrefix: '@',
    directives: [
      { label: 'Route', insert: 'Route(value = "/api/${1:items}", method = "${2|GET,POST,PUT,DELETE|}")', detail: 'Custom page or JSON API route' },
      { label: 'Admin', insert: 'Admin(group = "${1:Dashboard}", type = "${2|table,stats,log,detail,chart,form,action,import,toggle|}", title = "${3:Overview}", order = ${4:10})', detail: 'Expose endpoint/RPC in /_lyn/admin' },
      { label: 'Permission', insert: 'Permission(value = "${1:items.manage}", label = "${2:Manage Items}", group = "${3:Items}")', detail: 'Declare granular RBAC Permission Object' },
      { label: 'Auth', insert: 'Auth(role = "${1:admin}")', detail: 'Require authentication/role' },
      { label: 'Service', insert: 'Service("${1:billing}")', detail: 'Assign RPC to split microservice' },
      { label: 'RateLimit', insert: 'RateLimit(max = ${1:60}, per = ${2:60})', detail: 'Rate limit endpoint' },
      { label: 'Middleware', insert: 'Middleware("${1:auth}")', detail: 'Attach named middleware' },
    ],
    fnRegex: /\b(?:public|private|protected)\s+(?:static\s+)?(?:[A-Za-z0-9_<>, ?\[\]]+)\s+([A-Za-z_][A-Za-z0-9_]*)\s*\(([^)]*)\)/g,
  },
  lyncs: {
    id: 'lyncs',
    name: 'Lyn C#',
    ext: '.lyncs',
    ext2: '.lcs',
    cliName: 'lyncs',
    settingKey: 'cs',
    siblingRepo: 'lyn-cs',
    localBins: [['bin', 'lyncs']],
    buildArgs: ['cache', '.'],
    previewLang: 'csharp',
    defaultPort: 8085,
    arrowStyle: 'e => ',
    commentPrefix: '//',
    directivePrefix: '[',
    directives: [
      { label: 'Route', insert: 'Route("/api/${1:items}", Method = "${2|GET,POST,PUT,DELETE|}")]', detail: 'Custom page or JSON API route' },
      { label: 'Admin', insert: 'Admin(Group = "${1:Dashboard}", Type = AdminType.${2|Table,Stats,Log,Detail,Chart,Form,Action,Import,Toggle|}, Title = "${3:Overview}", Order = ${4:10})]', detail: 'Expose endpoint/RPC in /_lyn/admin' },
      { label: 'Permission', insert: 'Permission("${1:items.manage}", Label = "${2:Manage Items}", Group = "${3:Items}")]', detail: 'Declare granular RBAC Permission Object' },
      { label: 'Auth', insert: 'Auth(Role = "${1:admin}")]', detail: 'Require authentication/role' },
      { label: 'Service', insert: 'Service("${1:billing}")]', detail: 'Assign RPC to split microservice' },
      { label: 'RateLimit', insert: 'RateLimit(Max = ${1:60}, Per = ${2:60})]', detail: 'Rate limit endpoint' },
      { label: 'Middleware', insert: 'Middleware("${1:auth}")]', detail: 'Attach named middleware' },
    ],
    fnRegex: /\b(?:public|private|protected|internal)\s+(?:static\s+)?(?:async\s+)?(?:[A-Za-z0-9_<>, ?\[\]]+)\s+([A-Za-z_][A-Za-z0-9_]*)\s*\(([^)]*)\)/g,
  },
  lynl: {
    id: 'lynl',
    name: 'Lyn Lua',
    ext: '.lynl',
    ext2: '.llua',
    cliName: 'lynlua',
    settingKey: 'lua',
    siblingRepo: 'lyn-lua',
    localBins: [['bin', 'lynlua']],
    buildArgs: ['cache', '.'],
    previewLang: 'lua',
    defaultPort: 8000,
    arrowStyle: 'function(e) ',
    commentPrefix: '--',
    directivePrefix: '@',
    directives: [
      { label: 'route', insert: "route('${1|GET,POST,PUT,DELETE|}', '/api/${2:items}')", detail: 'Custom page or JSON API route' },
      { label: 'admin', insert: 'admin(group="${1:Dashboard}", type="${2|stats,table,chart,log,detail,form,import,action,custom|}", title="${3:Overview}", order=${4:10})', detail: 'Expose endpoint/RPC in /_lyn/admin' },
      { label: 'permission', insert: "permission('${1:items.manage}', label='${2:Manage Items}', group='${3:Items}')", detail: 'Declare granular RBAC Permission Object' },
      { label: 'auth', insert: "auth('${1:admin}')", detail: 'Require authentication/role' },
      { label: 'service', insert: "service('${1:billing}')", detail: 'Assign RPC to split microservice' },
      { label: 'rate_limit', insert: 'rate_limit(${1:60}, ${2:60})', detail: 'Fixed-window rate limit' },
      { label: 'middleware', insert: "middleware('${1:cors}')", detail: 'Attach named middleware' },
      { label: 'param', insert: 'param ${1:name} ${2:string}', detail: 'Typed parameter annotation' },
    ],
    fnRegex: /\b(?:local\s+)?function\s+([A-Za-z_][A-Za-z0-9_]*)\s*\(([^)]*)\)/g,
  },
  lynz: {
    id: 'lynz',
    name: 'Lyn Zig',
    ext: '.lynz',
    ext2: '.lzig',
    cliName: 'lynz',
    settingKey: 'zig',
    siblingRepo: 'lyn-zig',
    localBins: [['bin', 'lynz'], ['zig-out', 'bin', 'lynz']],
    buildArgs: ['build', '.'],
    previewLang: 'zig',
    defaultPort: 8080,
    arrowStyle: '(e) => ',
    commentPrefix: '//',
    directivePrefix: '//lyn:',
    directives: [
      { label: 'route', insert: 'route ${1|GET,POST,PUT,DELETE|} /api/${2:items}', detail: 'Custom page or JSON API route' },
      { label: 'admin', insert: 'admin group=${1:Dashboard} type=${2|table,stats,log,detail,chart,form,action,import,toggle|} title="${3:Overview}" order=${4:1}', detail: 'Expose endpoint/RPC in /_lyn/admin' },
      { label: 'permission', insert: 'permission ${1:items.manage} label="${2:Manage Items}" group="${3:Items}"', detail: 'Declare granular RBAC Permission Object' },
      { label: 'service', insert: 'service ${1:analytics}', detail: 'Assign RPC to split microservice' },
      { label: 'auth', insert: 'auth ${1:admin}', detail: 'Require authentication/role' },
      { label: 'ratelimit', insert: 'ratelimit ${1:60} ${2:60s}', detail: 'Fixed-window rate limit' },
      { label: 'middleware', insert: 'middleware ${1:auth}', detail: 'Attach named middleware' },
    ],
    fnRegex: /\b(?:pub\s+)?fn\s+([A-Za-z_][A-Za-z0-9_]*)\s*\(([^)]*)\)/g,
  },
  lynrs: {
    id: 'lynrs',
    name: 'Lyn Rust',
    ext: '.lynrs',
    ext2: '.lrs',
    cliName: 'lynrs',
    settingKey: 'rust',
    siblingRepo: 'lyn-rust',
    localBins: [['target', 'release', 'lynrs'], ['target', 'debug', 'lynrs'], ['bin', 'lynrs']],
    buildArgs: ['build', '.'],
    previewLang: 'rust',
    defaultPort: 8080,
    arrowStyle: '|e| ',
    commentPrefix: '//',
    directivePrefix: '#[',
    directives: [
      { label: 'route', insert: 'route("${1|GET,POST,PUT,DELETE|}", "/api/${2:items}")]', detail: 'Custom page or JSON API route' },
      { label: 'admin', insert: 'admin(group = "${1:Operations}", kind = "${2|table,stats,chart,log,detail,form,import,action,custom|}", title = "${3:Overview}")]', detail: 'Expose endpoint/RPC in /_lyn/admin' },
      { label: 'permission', insert: 'permission("${1:items.manage}", label = "${2:Manage Items}", group = "${3:Items}")]', detail: 'Declare granular RBAC Permission Object' },
      { label: 'auth', insert: 'auth(role = "${1:admin}")]', detail: 'Require authentication/role' },
      { label: 'service', insert: 'service("${1:billing}")]', detail: 'Assign RPC to split microservice' },
      { label: 'rate_limit', insert: 'rate_limit(max = ${1:60}, per = ${2:60})]', detail: 'Rate limit endpoint' },
      { label: 'middleware', insert: 'middleware("${1:auth}")]', detail: 'Attach named middleware' },
    ],
    fnRegex: /\b(?:pub(?:\([^)]*\))?\s+)?(?:async\s+)?fn\s+([A-Za-z_][A-Za-z0-9_]*)\s*\(([^)]*)\)/g,
  },
  lynd: {
    id: 'lynd',
    name: 'Lyn Dart',
    ext: '.lynd',
    ext2: '.ldart',
    cliName: 'lynd',
    settingKey: 'dart',
    siblingRepo: 'lyn-dart',
    localBins: [['bin', 'lynd']],
    buildArgs: ['build', '.'],
    previewLang: 'dart',
    defaultPort: 8080,
    arrowStyle: '(e) => ',
    commentPrefix: '//',
    directivePrefix: '@',
    directives: [
      { label: 'Route', insert: "Route('/api/${1:items}', method: '${2|GET,POST,PUT,DELETE|}')", detail: 'Custom page or JSON API route' },
      { label: 'Admin', insert: "Admin(group: '${1:Dashboard}', type: '${2|table,stats,log,detail,chart,form,action,import,toggle|}', title: '${3:Overview}')", detail: 'Expose endpoint/RPC in /_lyn/admin' },
      { label: 'Permission', insert: "Permission('${1:items.manage}', label: '${2:Manage Items}', group: '${3:Items}')", detail: 'Declare granular RBAC Permission Object' },
      { label: 'Auth', insert: "Auth(role: '${1:admin}')", detail: 'Require authentication/role' },
      { label: 'Service', insert: "Service('${1:billing}')", detail: 'Assign RPC to split microservice' },
      { label: 'RateLimit', insert: 'RateLimit(max: ${1:60}, per: ${2:60})', detail: 'Rate limit endpoint' },
      { label: 'Middleware', insert: "Middleware('${1:auth}')", detail: 'Attach named middleware' },
    ],
    fnRegex: /^[ \t]*(?:(?:static|external|abstract|async)\s+)*(?:[A-Za-z_][\w<>?,\s\[\]]*)\s+([A-Za-z_][A-Za-z0-9_]*)\s*\(([^)]*)\)/gm,
  },
  lynx: {
    id: 'lynx',
    name: 'Lyn Elixir',
    ext: '.lynx',
    ext2: '.lex',
    cliName: 'lynx',
    settingKey: 'elixir',
    siblingRepo: 'lyn-elixir',
    localBins: [['bin', 'lynx']],
    buildArgs: ['build', '.'],
    previewLang: 'elixir',
    defaultPort: 8080,
    arrowStyle: 'fn e -> ',
    commentPrefix: '#',
    directivePrefix: '@',
    directives: [
      { label: 'route', insert: 'route "/api/${1:items}", method: "${2|GET,POST,PUT,DELETE|}"', detail: 'Custom page or JSON API route' },
      { label: 'admin', insert: 'admin group: "${1:Dashboard}", type: :${2|table,stats,log,detail,chart,form,action,import,toggle|}, title: "${3:Overview}"', detail: 'Expose endpoint/RPC in /_lyn/admin' },
      { label: 'permission', insert: 'permission "${1:items.manage}", label: "${2:Manage Items}", group: "${3:Items}"', detail: 'Declare granular RBAC Permission Object' },
      { label: 'auth', insert: 'auth role: "${1:admin}"', detail: 'Require authentication/role' },
      { label: 'service', insert: 'service "${1:billing}"', detail: 'Assign RPC to split microservice' },
      { label: 'rate_limit', insert: 'rate_limit max: ${1:60}, per: ${2:60}', detail: 'Rate limit endpoint' },
      { label: 'middleware', insert: 'middleware "${1:auth}"', detail: 'Attach named middleware' },
    ],
    fnRegex: /\b(?:defcomponent|defp?)\s+([A-Za-z_][A-Za-z0-9_]*[?!]?)(?:\s*\(([^)]*)\))?/g,
  },
  lyne: {
    id: 'lyne',
    name: 'Lyn Erlang',
    ext: '.lyne',
    ext2: '.lerl',
    cliName: 'lyne',
    settingKey: 'erlang',
    siblingRepo: 'lyn-erlang',
    localBins: [['bin', 'lyne']],
    buildArgs: ['build', '.'],
    previewLang: 'erlang',
    defaultPort: 8080,
    arrowStyle: 'fun(E) -> ',
    commentPrefix: '%',
    directivePrefix: '-',
    directives: [
      { label: 'page', insert: 'page("/${1:path}").', detail: 'Declare page route' },
      { label: 'component', insert: 'component.', detail: 'Mark reusable component' },
      { label: 'route', insert: 'route({<<"${1|GET,POST,PUT,DELETE|}">>, <<"/api/${2:items}">>}).', detail: 'Custom JSON API route' },
      { label: 'admin', insert: 'admin(#{group => <<"${1:Dashboard}">>, type => <<"${2|table,stats,log,detail,chart,form,action,import,toggle|}">>, title => <<"${3:Overview}">>}).', detail: 'Expose endpoint/RPC in /_lyn/admin' },
      { label: 'permission', insert: 'permission(#{key => <<"${1:items.manage}">>, label => <<"${2:Manage Items}">>, group => <<"${3:Items}">>}).', detail: 'Declare granular RBAC Permission Object' },
      { label: 'auth', insert: 'auth(<<"${1:admin}">>).', detail: 'Require authentication/role' },
      { label: 'service', insert: 'service(<<"${1:billing}">>).', detail: 'Assign RPC to split microservice' },
    ],
    fnRegex: /^([a-zA-Z_][a-zA-Z0-9_]*)\s*\(([^)\n]*)\)\s*(?:when\b[^\n]*?)?->/gm,
  },
  lyno: {
    id: 'lyno',
    name: 'Lyn OCaml',
    ext: '.lyno',
    ext2: '.lml',
    cliName: 'lyno',
    settingKey: 'ocaml',
    siblingRepo: 'lyn-ocaml',
    localBins: [['_build', 'default', 'bin', 'main.exe'], ['bin', 'lyno']],
    buildArgs: ['build', '.'],
    previewLang: 'ocaml',
    defaultPort: 8080,
    arrowStyle: 'fun e -> ',
    commentPrefix: '(*',
    directivePrefix: '[@@',
    directives: [
      { label: 'route', insert: 'route "${1|GET,POST,PUT,DELETE|}", "/api/${2:items}"]', detail: 'Custom page or JSON API route' },
      { label: 'admin', insert: 'admin group="${1:Operations}", kind="${2|table,stats,chart,log,detail,form,import,action,custom|}", title="${3:Overview}"]', detail: 'Expose endpoint/RPC in /_lyn/admin' },
      { label: 'permission', insert: 'permission "${1:items.manage}", "${2:Manage Items}", "${3:Items}"]', detail: 'Declare granular RBAC Permission Object' },
      { label: 'auth', insert: 'auth "${1:admin}"]', detail: 'Require authentication/role' },
      { label: 'service', insert: 'service "${1:billing}"]', detail: 'Assign RPC to split microservice' },
      { label: 'rate_limit', insert: 'rate_limit ${1:60}, ${2:60}]', detail: 'Rate limit endpoint' },
      { label: 'middleware', insert: 'middleware "${1:auth}"]', detail: 'Attach named middleware' },
    ],
    fnRegex: /^let(?:\[[^\]]*\])?\s+(?:rec\s+)?([A-Za-z_][A-Za-z0-9_]*)[ \t]+([^=\n]+?)\s*=/gm,
  },
  lyncb: {
    id: 'lyncb',
    name: 'Lyn COBOL',
    ext: '.lyncb',
    ext2: '.lcob',
    cliName: 'lyncb',
    settingKey: 'cobol',
    siblingRepo: 'lyn-cobol',
    localBins: [['bin', 'lyncb']],
    buildArgs: ['build', '.'],
    previewLang: 'cobol',
    defaultPort: 8080,
    arrowStyle: '(e) => ',
    commentPrefix: '*>',
    directivePrefix: '@',
    directives: [
      { label: 'Route', insert: 'Route("/${1:path}")', detail: 'Custom page route' },
      { label: 'Endpoint', insert: 'Endpoint("${1|GET,POST,PUT,DELETE|}", "/api/${2:items}")', detail: 'Custom JSON API endpoint' },
      { label: 'Admin', insert: 'Admin(group="${1:Dashboard}", type="${2|table,stats,log,detail,chart,form,action,import,toggle|}", title="${3:Overview}")', detail: 'Expose panel in /_lyn/admin' },
      { label: 'Permission', insert: 'Permission("${1:items.manage}", label="${2:Manage Items}", group="${3:Items}")', detail: 'Declare granular RBAC Permission Object' },
      { label: 'Auth', insert: 'Auth("${1:admin}")', detail: 'Require authentication/role' },
      { label: 'Service', insert: 'Service("${1:billing}")', detail: 'Assign RPC to split microservice' },
      { label: 'Scheduled', insert: 'Scheduled("${1:*/5 * * * *}")', detail: 'Schedule recurring cron job' },
    ],
    fnRegex: /\bPROGRAM-ID\.\s+([A-Za-z][A-Za-z0-9_-]*)\s*\./gi,
  },
  lyns: {
    id: 'lyns',
    name: 'Lyn Swift',
    ext: '.lyns',
    ext2: '.lswift',
    cliName: 'lyns',
    settingKey: 'swift',
    siblingRepo: 'lyn-swift',
    localBins: [['bin', 'lyns']],
    buildArgs: ['build', '.'],
    previewLang: 'swift',
    defaultPort: 8080,
    arrowStyle: '(e) => ',
    commentPrefix: '//',
    directivePrefix: '@',
    directives: [
      { label: 'Route', insert: 'Route("${1|GET,POST,PUT,DELETE|}", "/api/${2:items}")', detail: 'Custom page or JSON API route' },
      { label: 'Admin', insert: 'Admin(group: "${1:Dashboard}", type: "${2|table,stats,log,detail,chart,form,action,import,toggle|}", title: "${3:Overview}")', detail: 'Expose endpoint/RPC in /_lyn/admin' },
      { label: 'Permission', insert: 'Permission("${1:items.manage}", label: "${2:Manage Items}", group: "${3:Items}")', detail: 'Declare granular RBAC Permission Object' },
      { label: 'Auth', insert: 'Auth', detail: 'Require authenticated session / role' },
      { label: 'Service', insert: 'Service("${1:billing}")', detail: 'Assign RPC to split microservice' },
      { label: 'RateLimit', insert: 'RateLimit(max: ${1:60}, decaySeconds: ${2:60})', detail: 'Rate limit endpoint' },
      { label: 'Middleware', insert: 'Middleware("${1:auth}")', detail: 'Attach named middleware' },
    ],
    fnRegex: /\b(?:(?:public|private|internal|fileprivate|open|static)\s+)*func\s+([A-Za-z_][A-Za-z0-9_]*)\s*\(([^)]*)\)/g,
  },
  lynt: {
    id: 'lynt',
    name: 'Lyn Tcl',
    ext: '.lynt',
    ext2: '.ltcl',
    cliName: 'lynt',
    settingKey: 'tcl',
    siblingRepo: 'lyn-tcl',
    localBins: [['bin', 'lynt']],
    buildArgs: ['build', '.'],
    previewLang: 'tcl',
    defaultPort: 8080,
    arrowStyle: '(e) => ',
    commentPrefix: '#',
    directivePrefix: '@',
    directives: [
      { label: 'Route', insert: 'Route("${1|GET,POST,PUT,DELETE|}", "/api/${2:items}")', detail: 'Custom page or JSON API route' },
      { label: 'Admin', insert: 'Admin(group="${1:Dashboard}", type="${2|table,stats,log,detail,chart,form,action,import,toggle|}", title="${3:Overview}")', detail: 'Expose endpoint/RPC in /_lyn/admin' },
      { label: 'Permission', insert: 'Permission("${1:items.manage}")', detail: 'Declare granular RBAC Permission' },
      { label: 'Auth', insert: 'Auth', detail: 'Require authenticated session' },
      { label: 'Server', insert: 'Server', detail: 'Mark server-side RPC proc' },
      { label: 'RateLimit', insert: 'RateLimit(${1:60}, ${2:60})', detail: 'Rate limit endpoint' },
      { label: 'Middleware', insert: 'Middleware("${1:auth}")', detail: 'Attach named middleware' },
    ],
    fnRegex: /\b(?:proc|fn)\s+((?:::)?[A-Za-z_][A-Za-z0-9_:]*)\s+\{([^{}]*)\}/g,
  },
  lyngl: {
    id: 'lyngl',
    name: 'Lyn Gleam',
    ext: '.lyngl',
    ext2: '.lgleam',
    cliName: 'lyngl',
    settingKey: 'gleam',
    siblingRepo: 'lyn-gleam',
    localBins: [['bin', 'lyngl']],
    buildArgs: ['build', '.'],
    previewLang: 'gleam',
    defaultPort: 8080,
    arrowStyle: '(e) => ',
    commentPrefix: '//',
    directivePrefix: '@',
    directives: [
      { label: 'Route', insert: 'Route("${1|GET,POST,PUT,DELETE|}", "/api/${2:items}")', detail: 'Custom page or JSON API route' },
      { label: 'Admin', insert: 'Admin(group="${1:Dashboard}", type="${2|table,stats,log,detail,chart,form,action,import,toggle|}", title="${3:Overview}")', detail: 'Expose endpoint/RPC in /_lyn/admin' },
      { label: 'Permission', insert: 'Permission("${1:items.manage}")', detail: 'Declare granular RBAC Permission' },
      { label: 'Auth', insert: 'Auth', detail: 'Require authenticated session' },
      { label: 'Server', insert: 'Server', detail: 'Mark server-side RPC function' },
      { label: 'RateLimit', insert: 'RateLimit(${1:60}, ${2:60})', detail: 'Rate limit endpoint' },
      { label: 'Middleware', insert: 'Middleware("${1:auth}")', detail: 'Attach named middleware' },
    ],
    fnRegex: /\b(?:pub\s+)?fn\s+([A-Za-z_][A-Za-z0-9_]*)\s*\(([^)]*)\)/g,
  },
  lync: {
    id: 'lync',
    name: 'Lyn C',
    ext: '.lync',
    ext2: '.lc',
    cliName: 'lync',
    settingKey: 'c',
    siblingRepo: 'lyn-c',
    localBins: [['bin', 'lync']],
    buildArgs: ['build', '.'],
    previewLang: 'c',
    defaultPort: 8080,
    arrowStyle: '(e) => ',
    commentPrefix: '//',
    directivePrefix: '@',
    directives: [
      { label: 'Route', insert: 'Route("/${1:path}")', detail: 'Custom page route' },
      { label: 'Endpoint', insert: 'Endpoint("${1|GET,POST,PUT,DELETE|}", "/api/${2:items}")', detail: 'Custom JSON REST endpoint' },
      { label: 'Admin', insert: 'Admin(group="${1:Dashboard}", type="${2|stats,table,chart,log,detail,form,action,import,custom|}", title="${3:Overview}", order=${4:1})', detail: 'Expose endpoint/RPC in /_lyn/admin' },
      { label: 'Permission', insert: 'Permission("${1:items.manage}", group="${2:Items}", label="${3:Manage Items}")', detail: 'Declare granular RBAC Permission Object' },
      { label: 'Auth', insert: 'Auth("${1:admin}")', detail: 'Require authenticated session / role' },
      { label: 'Server', insert: 'Server', detail: 'Mark server-side RPC function' },
      { label: 'Job', insert: 'Job("${1:export_csv}")', detail: 'Register durable SQLite queue job handler' },
      { label: 'Scheduled', insert: 'Scheduled("${1:*/5 * * * *}")', detail: 'Register 5-field cron scheduled task' },
      { label: 'Service', insert: 'Service("${1:billing}")', detail: 'Assign RPC to split microservice' },
      { label: 'RateLimit', insert: 'RateLimit(max=${1:60}, window=${2:60})', detail: 'Per-IP sliding window rate limit' },
    ],
    fnRegex: /^[ \t]*(?:(?:static|inline|extern)\s+)*(?:const\s+)?(?:struct\s+)?(?:LynNode|LynVal|void|int|int64_t|uint64_t|size_t|double|float|bool|char)(?:\s*\*\s*|\s+)([A-Za-z_][A-Za-z0-9_]*)\s*\(([^)]*)\)/gm,
  },
  lyncpp: {
    id: 'lyncpp',
    name: 'Lyn C++',
    ext: '.lyncpp',
    ext2: '.lcpp',
    cliName: 'lyncpp',
    settingKey: 'cpp',
    siblingRepo: 'lyn-cpp',
    localBins: [['bin', 'lyncpp']],
    buildArgs: ['check', '.'],
    previewLang: 'cpp',
    defaultPort: 8080,
    arrowStyle: '[&](const lyn::Event& e) { ',
    commentPrefix: '//',
    directivePrefix: '@',
    directives: [
      { label: 'Route', insert: 'Route("/${1:path}")', detail: 'Custom page route' },
      { label: 'Endpoint', insert: 'Endpoint("${1|GET,POST,PUT,DELETE|}", "/api/${2:items}")', detail: 'Custom JSON REST endpoint' },
      { label: 'Admin', insert: 'Admin(group="${1:Dashboard}", type="${2|table,stats,chart,log,detail,form,action,import,custom|}", title="${3:Overview}", order=${4:1})', detail: 'Expose endpoint/RPC in /_lyn/admin' },
      { label: 'Permission', insert: 'Permission("${1:items.manage}")', detail: 'Require granular RBAC permission' },
      { label: 'Public', insert: 'Public', detail: 'Allow unauthenticated RPC/endpoint access' },
      { label: 'Auth', insert: 'Auth("${1:admin}")', detail: 'Require authenticated session / role' },
      { label: 'Job', insert: 'Job("${1:export_csv}")', detail: 'Register durable SQLite queue job handler' },
      { label: 'Scheduled', insert: 'Scheduled("${1:*/5 * * * *}")', detail: 'Register 5-field cron scheduled task' },
      { label: 'Service', insert: 'Service("${1:billing}")', detail: 'Assign RPC to split microservice' },
      { label: 'RateLimit', insert: 'RateLimit(${1:60}, ${2:60})', detail: 'Sliding window rate limit' },
      { label: 'Init', insert: 'Init', detail: 'Run function at application startup' },
    ],
    fnRegex: /^[ \t]*(?:(?:static|inline|constexpr)\s+)*(?:const\s+)?(?:[A-Za-z_][\w:]*(?:<[^()]*>)?(?:\s*[&*]+\s*|\s+))([A-Za-z_][A-Za-z0-9_]*)\s*\(([^)]*)\)\s*(?:const\s*)?(?:noexcept\s*)?\{/gm,
  },
  lynpa: {
    id: 'lynpa',
    name: 'Lyn Pascal',
    ext: '.lynpa',
    ext2: '.lpas',
    cliName: 'lynpa',
    settingKey: 'pascal',
    siblingRepo: 'lyn-pascal',
    localBins: [['bin', 'lynpa']],
    buildArgs: ['check', '.'],
    previewLang: 'pascal',
    defaultPort: 8080,
    arrowStyle: 'procedure(e) begin ',
    commentPrefix: '//',
    directivePrefix: '@',
    directives: [
      { label: 'Page', insert: "Page('/${1:path}')", detail: 'Page component route' },
      { label: 'Route', insert: "Route('${1|GET,POST,PUT,DELETE|}', '/api/${2:items}')", detail: 'Custom JSON REST endpoint' },
      { label: 'Layout', insert: 'Layout', detail: 'Directory layout wrapper' },
      { label: 'NotFound', insert: 'NotFound', detail: '404 Not Found handler' },
      { label: 'Component', insert: 'Component', detail: 'Reusable UI component' },
      { label: 'Rpc', insert: 'Rpc', detail: 'Server-side RPC callable from event handlers' },
      { label: 'Public', insert: 'Public', detail: 'Allow unauthenticated RPC/endpoint access' },
      { label: 'Auth', insert: "Auth('${1:admin}')", detail: 'Require authenticated session / role' },
      { label: 'Permission', insert: "Permission('${1:items.manage}', '${2:Manage Items}', '${3:Items}')", detail: 'Declare granular RBAC Permission' },
      { label: 'Admin', insert: "Admin(group='${1:Dashboard}', type='${2|table,stats,chart,log,detail,form,action,import|}', title='${3:Overview}', order=${4:10})", detail: 'Expose RPC in /_lyn/admin' },
      { label: 'RateLimit', insert: 'RateLimit(${1:60}, ${2:60})', detail: 'Sliding window rate limit' },
      { label: 'Middleware', insert: "Middleware('${1:auth}')", detail: 'Attach named middleware' },
      { label: 'Service', insert: "Service('${1:billing}')", detail: 'Assign RPC to split microservice' },
      { label: 'Schedule', insert: "Schedule('${1:*/5 * * * *}')", detail: 'Register 5-field cron scheduled task' },
      { label: 'Unit', insert: "Unit('${1:unit_name}')", detail: 'Explicit Pascal unit name for cross-file uses' },
    ],
    fnRegex: /^[ \t]*(?:function|procedure)\s+([A-Za-z_][A-Za-z0-9_]*)\s*(?:\(([^)]*)\))?/gim,
  },
  lynroc: {
    id: 'lynroc',
    name: 'Lyn Roc',
    ext: '.lynroc',
    ext2: '.lroc',
    cliName: 'lynroc',
    settingKey: 'roc',
    siblingRepo: 'lyn-roc',
    localBins: [['bin', 'lynroc']],
    buildArgs: ['check', '.'],
    previewLang: 'roc',
    defaultPort: 8080,
    arrowStyle: '|e| { ',
    commentPrefix: '#',
    directivePrefix: '@',
    directives: [
      { label: 'Page', insert: 'Page("/${1:path}")', detail: 'Page component route' },
      { label: 'Layout', insert: 'Layout', detail: 'Directory layout wrapper' },
      { label: 'NotFound', insert: 'NotFound', detail: '404 Not Found handler' },
      { label: 'Rpc', insert: 'Rpc', detail: 'Server-side RPC callable from event handlers' },
      { label: 'Public', insert: 'Public', detail: 'Allow unauthenticated RPC/endpoint access' },
      { label: 'Auth', insert: 'Auth("${1:admin}")', detail: 'Require authenticated session / role' },
      { label: 'Permission', insert: 'Permission("${1:items.manage}")', detail: 'Require granular RBAC permission' },
      { label: 'RateLimit', insert: 'RateLimit(${1:60}, ${2:60})', detail: 'Sliding window rate limit (max, seconds)' },
      { label: 'Admin', insert: 'Admin(group="${1:Dashboard}", type="${2|table,stats,chart,log,detail,form,action|}", title="${3:Overview}", order=${4:1})', detail: 'Expose RPC in /_lyn/admin' },
      { label: 'Route', insert: 'Route("${1|GET,POST,PUT,PATCH,DELETE|}", "/api/${2:items}")', detail: 'Custom HTTP/JSON API route' },
      { label: 'Schedule', insert: 'Schedule("${1:*/5 * * * *}")', detail: 'Register 5-field Vixie cron scheduled task' },
      { label: 'Service', insert: 'Service("${1:billing}")', detail: 'Assign RPC to split microservice' },
      { label: 'Module', insert: 'Module(${1:CustomModule})', detail: 'Explicit Roc module name for cross-file imports' },
    ],
    fnRegex: /^([A-Za-z_][A-Za-z0-9_]*!?)\s*=\s*\|([^|\n]*)\|/gm,
  },
  lynmojo: {
    id: 'lynmojo',
    name: 'Lyn Mojo',
    ext: '.lynmojo',
    ext2: '.lmojo',
    cliName: 'lynmojo',
    settingKey: 'mojo',
    siblingRepo: 'lyn-mojo',
    localBins: [['bin', 'lynmojo']],
    buildArgs: ['build', '.'],
    previewLang: 'mojo',
    defaultPort: 8080,
    arrowStyle: 'lambda e: ',
    commentPrefix: '#',
    directivePrefix: '@',
    directives: [
      { label: 'page', insert: 'page("/${1:path}")', detail: 'Page component route' },
      { label: 'layout', insert: 'layout', detail: 'Directory layout wrapper' },
      { label: 'not_found', insert: 'not_found', detail: '404 Not Found handler' },
      { label: 'component', insert: 'component', detail: 'Reusable UI component' },
      { label: 'rpc', insert: 'rpc', detail: 'Server-side RPC callable from event handlers' },
      { label: 'public', insert: 'public', detail: 'Allow unauthenticated RPC/endpoint access' },
      { label: 'auth', insert: 'auth', detail: 'Require authenticated session' },
      { label: 'permission', insert: 'permission("${1:items.manage}")', detail: 'Require granular RBAC permission' },
      { label: 'rate_limit', insert: 'rate_limit(${1:60}, ${2:60})', detail: 'Sliding window rate limit (max, seconds)' },
      { label: 'admin', insert: 'admin(group="${1:Dashboard}", type="${2|table,stats,chart,log,detail,form,action|}", title="${3:Overview}", order=${4:1})', detail: 'Expose RPC in /_lyn/admin' },
      { label: 'route', insert: 'route("${1|GET,POST,PUT,PATCH,DELETE|}", "/api/${2:items}")', detail: 'Custom HTTP/JSON API route' },
      { label: 'schedule', insert: 'schedule("${1:*/5 * * * *}")', detail: 'Register 5-field Vixie cron scheduled task' },
      { label: 'service', insert: 'service("${1:billing}")', detail: 'Assign RPC to split microservice' },
    ],
    fnRegex: /^[ \t]*def\s+([A-Za-z_][A-Za-z0-9_]*)(?:\[(?:[^\[\]]|\[[^\[\]]*\])*\])?\s*\(((?:[^()]|\([^()]*\))*)\)/gm,
  },
};

const ALL_LANGUAGE_IDS = Object.keys(LANGUAGES);
const NON_PHP_LANGUAGE_IDS = ALL_LANGUAGE_IDS.filter((id) => id !== 'lyn');

function isLynLanguage(langId) {
  return Object.prototype.hasOwnProperty.call(LANGUAGES, langId);
}

/**
 * Finds the nearest directory containing `lyn.json` above `fsPath`.
 */
function findProjectRootPath(fsPath) {
  if (!fsPath) return null;
  let dir = fs.existsSync(fsPath) && fs.statSync(fsPath).isDirectory() ? fsPath : path.dirname(fsPath);
  for (let i = 0; i < 15; i++) {
    if (fs.existsSync(path.join(dir, 'lyn.json'))) return dir;
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  return null;
}

/**
 * Resolves how to invoke the CLI for a given Lyn language.
 * Returns `{ cmd, prefixArgs, cwd, foundOnDisk }`.
 */
function resolveLanguageCli(langId, docFsPath, workspacePaths = [], config = {}) {
  const spec = LANGUAGES[langId];
  if (!spec) return null;

  const projectRoot = findProjectRootPath(docFsPath)
    || (docFsPath ? path.dirname(docFsPath) : null)
    || workspacePaths[0]
    || process.cwd();

  const customBin = (config[`${spec.settingKey}.binPath`] || '').trim();
  if (customBin) {
    return { cmd: customBin, prefixArgs: [], cwd: projectRoot, foundOnDisk: fs.existsSync(customBin) };
  }

  // Build candidate directories: ancestors of doc, workspace folders, and sibling repo checkouts
  const searchDirs = [];
  const seen = new Set();
  const addDir = (d) => {
    if (!d) return;
    const resolved = path.resolve(d);
    if (!seen.has(resolved)) {
      seen.add(resolved);
      searchDirs.push(resolved);
    }
  };

  if (docFsPath) {
    let dir = fs.existsSync(docFsPath) && fs.statSync(docFsPath).isDirectory() ? docFsPath : path.dirname(docFsPath);
    for (let i = 0; i < 12; i++) {
      addDir(dir);
      addDir(path.join(dir, spec.siblingRepo));
      const parent = path.dirname(dir);
      if (parent === dir) break;
      dir = parent;
    }
  }
  for (const wf of workspacePaths) {
    addDir(wf);
    addDir(path.join(path.dirname(wf), spec.siblingRepo));
  }
  // A framework checkout next to lyn-editors/ (this extension is lyn-editors/vscode/)
  addDir(path.join(path.resolve(__dirname, '..', '..'), spec.siblingRepo));

  const isWin = process.platform === 'win32';
  for (const d of searchDirs) {
    for (const relParts of spec.localBins) {
      const candidate = path.join(d, ...relParts);
      const winCandidate = isWin ? `${candidate}.exe` : candidate;
      if (fs.existsSync(winCandidate) && fs.statSync(winCandidate).isFile()) {
        if (langId === 'lyn') {
          const phpBin = (config.phpPath || 'php').trim() || 'php';
          return { cmd: phpBin, prefixArgs: [winCandidate], cwd: projectRoot, foundOnDisk: true };
        }
        return { cmd: winCandidate, prefixArgs: [], cwd: projectRoot, foundOnDisk: true };
      }
    }
    if (langId === 'lyng' && fs.existsSync(path.join(d, 'cmd', 'lyn', 'main.go'))) {
      return { cmd: 'go', prefixArgs: ['run', path.join(d, 'cmd', 'lyn')], cwd: d, foundOnDisk: true };
    }
  }

  return { cmd: spec.cliName, prefixArgs: [], cwd: projectRoot, foundOnDisk: false };
}

/** Whether the command `resolveLanguageCli` returned is there to run: a file, or a program on the PATH. */
function commandExists(cli) {
  if (cli.foundOnDisk) return true;
  if (/[\\/]/.test(cli.cmd)) return fs.existsSync(cli.cmd);
  const endings = process.platform === 'win32' ? ['', ...(process.env.PATHEXT || '.EXE;.CMD;.BAT').split(';')] : [''];
  return (process.env.PATH || '').split(path.delimiter).some((dir) => dir && endings.some((end) => fs.existsSync(path.join(dir, cli.cmd + end))));
}

function missingCommand(langId, cli) {
  return `Can't find the ${path.basename(cli.cmd)} command. Put it on the PATH or name it in lyn.${LANGUAGES[langId].settingKey}.binPath.`;
}

/**
 * Extracts local component and function declarations from source text for fallback outline/completions.
 */
function extractSymbolsFallback(langId, text) {
  const spec = LANGUAGES[langId];
  if (!spec || !spec.fnRegex) return [];
  const flags = spec.fnRegex.flags.includes('g') ? spec.fnRegex.flags : `${spec.fnRegex.flags}g`;
  const re = new RegExp(spec.fnRegex.source, flags);
  const out = [];
  let m;
  while ((m = re.exec(text)) !== null) {
    const name = m[1];
    const params = (m[2] || '').trim();
    const prefix = text.slice(0, m.index);
    const line = prefix.split('\n').length - 1;
    const isErlComp = langId === 'lyne' && /(?:^|\n)-(?:component|page|layout)\b[^\n]*\n\s*$/.test(prefix);
    const isMojoComp = langId === 'lynmojo' && /(?:^|\n)[ \t]*@(?:component|page|layout|not_found)\b[^\n]*(?:\n[ \t]*@[^\n]*)*\n[ \t]*$/.test(prefix);
    out.push({
      name,
      params,
      line,
      isComponent: /^[A-Z]/.test(name) || isErlComp || isMojoComp,
    });
  }
  return out;
}

/**
 * Zero-dependency LSP 3.17 JSON-RPC 2.0 client over stdio.
 * Decoupled from `vscode` via callbacks so it can also be tested directly in Node.js.
 */
class LspBridge {
  constructor(cli, rootUri, callbacks = {}) {
    this.cli = cli;
    this.rootUri = rootUri;
    this.onDiagnostics = callbacks.onDiagnostics || (() => {});
    this.onLog = callbacks.onLog || (() => {});
    this.onEnded = callbacks.onEnded || (() => {});
    this.guarding = callbacks.guard; // limits for the tests
    this.guard = null;
    this.ended = []; // when a server was ended because it took too much memory
    this.spawn = callbacks.spawn || ((...args) => cp.spawn(...args)); // the extension's own refuses in Restricted Mode
    this.proc = null;
    this.buf = Buffer.alloc(0);
    this.nextId = 1;
    this.pending = new Map();
    this.ready = null;
    this.failed = false;
    this.openDocs = new Set();
    this.capabilities = null;
  }

  /** Whether the server says it answers this request. Some never reply to one they don't know. */
  supports(method) {
    const provider = { hover: 'hoverProvider', definition: 'definitionProvider', completion: 'completionProvider', documentSymbol: 'documentSymbolProvider' }[method.replace('textDocument/', '')];
    return !provider || !this.capabilities || !!this.capabilities[provider];
  }

  start() {
    if (this.ready) return this.ready;
    if (this.failed) return Promise.resolve(false);

    this.ready = new Promise((resolve) => {
      try {
        this.proc = this.spawn(this.cli.cmd, [...this.cli.prefixArgs, 'lsp'], {
          cwd: this.cli.cwd,
          stdio: ['pipe', 'pipe', 'pipe'],
        });
      } catch (err) {
        this.failed = true;
        this.onLog(`[LSP] Failed to spawn ${this.cli.cmd} lsp: ${err.message}\n`);
        resolve(false);
        return;
      }

      this.guard = guard(this.proc.pid, (mb) => this._end(mb), this.guarding);
      let settled = false;
      const finish = (ok) => {
        if (!settled) {
          settled = true;
          resolve(ok);
        }
      };

      this.proc.on('error', (err) => {
        this.failed = true;
        this.onLog(`[LSP] Spawn error for ${this.cli.cmd}: ${err.message}\n`);
        this._rejectAll();
        this.proc = null;
        this.ready = null;
        finish(false);
      });

      this.proc.stdout.on('data', (chunk) => this._onData(chunk));
      this.proc.stderr.on('data', (chunk) => this.onLog(chunk.toString()));
      const { proc } = this;
      proc.on('exit', () => {
        if (this.proc !== proc) return; // ended by us, and maybe another one runs already
        this._rejectAll();
        this.proc = null;
        this.ready = null;
        this.openDocs.clear();
        finish(false);
      });

      const initTimeout = setTimeout(() => {
        this.onLog(`[LSP] Timeout initializing ${this.cli.cmd} lsp\n`);
        finish(false);
      }, 10000);

      this.request('initialize', {
        processId: process.pid,
        rootUri: this.rootUri || null,
        capabilities: {
          textDocument: {
            hover: { contentFormat: ['markdown', 'plaintext'] },
            completion: { completionItem: { snippetSupport: true } },
            documentSymbol: { hierarchicalDocumentSymbolSupport: true },
          },
        },
      }).then((res) => {
        clearTimeout(initTimeout);
        if (res) {
          this.capabilities = res.capabilities || null;
          this.notify('initialized', {});
          finish(true);
        } else {
          finish(false);
        }
      }).catch(() => {
        clearTimeout(initTimeout);
        finish(false);
      });
    });

    return this.ready;
  }

  /** The server has taken too much memory without an answer. The third time in ten minutes it stays off. */
  _end(mb) {
    const { proc } = this;
    if (!proc) return;
    const now = Date.now();
    this.ended = this.ended.filter((at) => now - at < 600000).concat(now);
    this.failed = this.ended.length >= 3;
    this.onLog(`[LSP] ${this.cli.cmd} lsp took ${Math.round(mb)} MB without an answer and was ended\n`);
    proc.kill('SIGKILL'); // it doesn't listen any more
    this._rejectAll();
    this.proc = null;
    this.ready = null;
    this.openDocs.clear();
    this.onEnded(mb, this.failed, this.ended.length);
  }

  _rejectAll() {
    if (this.guard) this.guard.answered();
    for (const { resolve } of this.pending.values()) resolve(null);
    this.pending.clear();
  }

  _send(payload) {
    if (!this.proc || !this.proc.stdin || !this.proc.stdin.writable) return;
    const body = Buffer.from(JSON.stringify(payload), 'utf8');
    const header = Buffer.from(`Content-Length: ${body.length}\r\n\r\n`, 'utf8');
    try {
      this.proc.stdin.write(Buffer.concat([header, body]));
      if (this.guard) this.guard.sent();
    } catch (_) {
      // Ignore broken pipe during shutdown
    }
  }

  request(method, params, timeoutMs = 8000) {
    return new Promise((resolve) => {
      if (!this.proc || !this.supports(method)) {
        resolve(null);
        return;
      }
      const id = this.nextId++;
      const timer = setTimeout(() => {
        if (this.pending.has(id)) {
          this.pending.delete(id);
          resolve(null);
        }
      }, timeoutMs);
      this.pending.set(id, {
        resolve: (val) => {
          clearTimeout(timer);
          resolve(val);
        },
      });
      this._send({ jsonrpc: '2.0', id, method, params });
    });
  }

  notify(method, params) {
    this._send({ jsonrpc: '2.0', method, params });
  }

  _onData(chunk) {
    if (this.guard) this.guard.answered();
    this.buf = Buffer.concat([this.buf, chunk]);
    while (true) {
      let sepLen = 4;
      let idx = this.buf.indexOf('\r\n\r\n');
      const lfIdx = this.buf.indexOf('\n\n');
      if (lfIdx >= 0 && (idx < 0 || lfIdx < idx)) {
        idx = lfIdx;
        sepLen = 2;
      }
      if (idx < 0) return;
      const hdr = this.buf.subarray(0, idx).toString('utf8');
      const m = /Content-Length:\s*(\d+)/i.exec(hdr);
      if (!m) {
        this.buf = this.buf.subarray(idx + sepLen);
        continue;
      }
      const len = parseInt(m[1], 10);
      const total = idx + sepLen + len;
      if (this.buf.length < total) return;
      const raw = this.buf.subarray(idx + sepLen, total).toString('utf8');
      this.buf = this.buf.subarray(total);
      let msg;
      try {
        msg = JSON.parse(raw);
      } catch {
        continue;
      }
      if (msg.id !== undefined && this.pending.has(msg.id)) {
        const { resolve } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        resolve(msg.error ? null : msg.result);
      } else if (msg.method === 'textDocument/publishDiagnostics' && msg.params) {
        this.onDiagnostics(msg.params);
      }
    }
  }

  stop() {
    if (!this.proc) return;
    try {
      this.notify('shutdown', null);
      this.notify('exit', null);
      this.proc.kill();
    } catch (_) {
      // ignore
    }
    this._rejectAll();
    this.proc = null;
    this.ready = null;
    this.openDocs.clear();
  }
}

module.exports = {
  LANGUAGES,
  ALL_LANGUAGE_IDS,
  NON_PHP_LANGUAGE_IDS,
  VOID_TAGS,
  JSX_EVENTS,
  SHARED_HOVERS,
  isLynLanguage,
  findProjectRootPath,
  resolveLanguageCli,
  commandExists,
  missingCommand,
  extractSymbolsFallback,
  LspBridge,
};
