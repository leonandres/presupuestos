/* Arranque de la aplicación */
function startApp(){
  try{
    const savedData=localStorage.getItem(LOCAL_STORAGE_KEY);
    if(savedData)loadData(JSON.parse(savedData));
  }catch(error){}
  renderApp();
  initFirebase();
}
startApp();