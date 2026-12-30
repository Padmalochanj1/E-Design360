try{let d=JSON.parse(localStorage.getItem('edesign360'));if(d?.project?.sheets?.length){project=d.project;custom=d.custom||[]}}catch{}
ensureSchema();$('pname').value=project.name;lib();render();setZoom();setInterval(persist,2000);addEventListener('pagehide',persist);
