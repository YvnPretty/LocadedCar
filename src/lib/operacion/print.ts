type Table={title:string;headers:string[];rows:string[][]};
export function printReport(title:string,items:[string,string][],tables:Table[]=[]){
 const win=window.open('','_blank');if(!win)return false;
 const doc=win.document;doc.title='LocadedCar | '+title;
 const css=doc.createElement('style');css.textContent='body{font:12px system-ui;color:#172d24;margin:24px}h1{font-size:20px}h2{font-size:15px;margin-top:24px}p{margin:5px 0}table{width:100%;border-collapse:collapse}td,th{border-bottom:1px solid #ccc;padding:6px;text-align:left;overflow-wrap:anywhere}thead{display:table-header-group}tr{break-inside:avoid}@media print{body{margin:8mm}}';doc.head.append(css);
 const h=doc.createElement('h1');h.textContent='LOCADEDCAR · '+title;doc.body.append(h);
 for(const [label,value] of items){const p=doc.createElement('p');p.textContent=label+': '+value;doc.body.append(p);}
 for(const data of tables){const h=doc.createElement('h2');h.textContent=data.title;doc.body.append(h);const table=doc.createElement('table'),thead=doc.createElement('thead'),header=doc.createElement('tr');for(const v of data.headers){const th=doc.createElement('th');th.textContent=v;header.append(th);}thead.append(header);table.append(thead);const body=doc.createElement('tbody');for(const row of data.rows){const tr=doc.createElement('tr');for(const v of row){const td=doc.createElement('td');td.textContent=v;tr.append(td);}body.append(tr);}table.append(body);doc.body.append(table);}
 win.focus();win.print();return true;
}
