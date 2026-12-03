// verificarImports(): checa imports relativos e símbolos exportados de arquivos locais.
// Origem: typescript (compilador), fs/path (Node.js). Não exige node_modules React.
const ts = require('typescript'), fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..');
const dirs = [path.join(root,'src'),path.join(root,'prefeitura-web','src')];
let arquivos = [], erros = [];
function walk(dir) {
  for (const e of fs.readdirSync(dir,{withFileTypes:true})) {
    const p = path.join(dir,e.name);
    if(e.isDirectory()) walk(p);
    else if(/\.tsx?$/.test(p)) arquivos.push(p);
  }
}
for(const d of dirs) walk(d);
for(const x of ['App.tsx','Cadastro.tsx','index.ts','config.ts']) arquivos.push(path.join(root,x));
function resolveImport(from,name){
  const base=path.resolve(path.dirname(from),name);
  return [base,base+'.tsx',base+'.ts',base+'.d.ts',base+'.css',path.join(base,'index.ts'),path.join(base,'index.tsx')].find(fs.existsSync);
}
for(const file of arquivos){
  const tree=ts.createSourceFile(file,fs.readFileSync(file,'utf8'),ts.ScriptTarget.Latest,true,file.endsWith('.tsx')?ts.ScriptKind.TSX:ts.ScriptKind.TS);
  for(const d of tree.parseDiagnostics) erros.push(`${file}: erro de sintaxe: ${d.messageText}`);
  for(const node of tree.statements){
    if(!ts.isImportDeclaration(node)||!ts.isStringLiteral(node.moduleSpecifier))continue;
    const name=node.moduleSpecifier.text;
    if(!name.startsWith('.'))continue;
    const target=resolveImport(file,name);
    if(!target){erros.push(`${file}: import não resolvido ${name}`);continue;}
    // Checks named exported symbols without needing the React type library.
    if(node.importClause?.namedBindings && ts.isNamedImports(node.importClause.namedBindings) && !target.endsWith('.css')) {
      const src=ts.createSourceFile(target,fs.readFileSync(target,'utf8'),ts.ScriptTarget.Latest,true,target.endsWith('.tsx')?ts.ScriptKind.TSX:ts.ScriptKind.TS);
      const exports=new Set();
      for(const st of src.statements){
        if(st.modifiers?.some(m=>m.kind===ts.SyntaxKind.ExportKeyword)) {
          if(st.name?.text) exports.add(st.name.text);
          if(ts.isVariableStatement(st)) st.declarationList.declarations.forEach(d=>{
            if(ts.isIdentifier(d.name)) exports.add(d.name.text);
          });
        }
        if(ts.isExportDeclaration(st) && st.exportClause && ts.isNamedExports(st.exportClause))
          st.exportClause.elements.forEach(e=>exports.add(e.name.text));
      }
      node.importClause.namedBindings.elements.forEach(e=>{
        const imported=(e.propertyName||e.name).text;
        if(!exports.has(imported)) erros.push(`${file}: ${name} não exporta ${imported}`);
      });
    }
  }
}
console.log(`${arquivos.length} arquivos TypeScript analisados. Problemas de sintaxe/import: ${erros.length}`);
erros.forEach(e=>console.error(e));
if(erros.length)process.exitCode=1;
