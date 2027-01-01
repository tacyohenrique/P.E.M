// Real-service suites may only run against an isolated local app with a separately
// designated disposable Supabase staging project. Never target the historical live project.
export function assertStagingTarget(app:string|undefined, db:string|undefined, stageRef:string|undefined) {
 const appURL=new URL(app??'about:blank');
 if(appURL.protocol!=='http:'||!['127.0.0.1','localhost','[::1]'].includes(appURL.hostname))throw Error('Use um servidor de staging local isolado.');
 if(!stageRef||!/^[a-z]{20}$/.test(stageRef)||stageRef==='jfvfckkulpcqvhkjwgvy')throw Error('Projeto descartável de staging não autorizado.');
 if(db!==`https://${stageRef}.supabase.co`)throw Error('A conexão não corresponde ao staging explicitamente selecionado.');
}
