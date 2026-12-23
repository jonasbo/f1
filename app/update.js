const {app}=require('electron')
const {UpdateManager,FileSource,GithubSource}=require('velopack')
let manager,found
// GitHub Releases, or the folder in F1_UPDATES, which the installer test uses.
try{manager=new UpdateManager(process.env.F1_UPDATES?new FileSource(process.env.F1_UPDATES):new GithubSource('https://github.com/jonasbo/f1'))}
catch{} // not installed with the installer, so there is nothing to update
const version=()=>manager?.getCurrentVersion()
async function check(){
 if(!manager)return null
 try{found=await manager.checkForUpdatesAsync()}
 catch(err){throw Error('Zoeken naar updates mislukt: '+err.message)}
 return found?.TargetFullRelease.Version??null
}
async function install(){
 if(!found)return
 try{
  await manager.downloadUpdateAsync(found)
  // The updater waits until the app has closed, replaces it and opens it again.
  manager.waitExitThenApplyUpdate(found,false,true)
 }catch(err){throw Error('Bijwerken mislukt: '+err.message)}
 app.quit()
}
module.exports={version,check,install}
