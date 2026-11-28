const result=document.querySelector('#result');
document.querySelector('#restore').onclick=async()=>{
  try {
    const session=JSON.parse(localStorage.getItem('farm-session')||'null');
    if(session?.role!=='host')throw Error('Open this page from the host browser after starting the game.');
    const file=document.querySelector('#file').files[0];
    if(!file)throw Error('Choose a save file first.');
    const game=JSON.parse(await file.text());
    const response=await fetch('/api/host/restore',{method:'POST',headers:{'content-type':'application/json',authorization:`Bearer ${session.token}`},body:JSON.stringify({code:session.code,game})});
    const data=await response.json();
    if(!response.ok)throw Error(data.error||'Restore failed.');
    result.textContent='Game restored. Return to the dashboard.';
  } catch(error) { result.textContent=error.message; result.className='warning error'; }
};
