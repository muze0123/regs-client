import type { RegulationQuestion } from './questions';

const assets = import.meta.env.BASE_URL + 'question-report/';
function stamp() {
  return new Date().toLocaleString('sv-SE').replace(/\D/g, '');
}
function text(html: string) {
  const doc = new DOMParser().parseFromString(html.replace(/<br\s*\/?>|<\/p>/gi, '\n'), 'text/html');
  return doc.body.textContent?.trim() || '';
}
export function allFiles(q: RegulationQuestion) {
  return [...q.attachments, ...q.reply?.attachments ?? [], ...(q.followups ?? []).flatMap(f => [...f.attachments, ...f.reply?.attachments ?? []])];
}
export function download(file: Blob, name: string) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(file);
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}
export async function zipFiles(q: RegulationQuestion) {
  const {default: JSZip} = await import('jszip');
  const zip = new JSZip();
  const used = new Set<string>();
  for (const file of allFiles(q)) {
    const base = file.name.replace(/[/\\]/g, '_').replace(/^\.+$/, '_');
    const split = base.lastIndexOf('.') > 0 ? base.lastIndexOf('.') : base.length;
    let name = base;
    let i = 1;
    while (used.has(name.toLowerCase())) name = base.slice(0, split) + ' (' + i++ + ')' + base.slice(split);
    used.add(name.toLowerCase());
    zip.file(name, await file.arrayBuffer());
  }
  download(await zip.generateAsync({type: 'blob'}), '答疑文件汇总包_' + stamp() + '.zip');
}
export async function exportWorkbook(q: RegulationQuestion) {
  await exportQuestionWorkbook([q]);
}

async function exportQuestionWorkbook(questions: RegulationQuestion[]) {
  const {default: ExcelJS} = await import('exceljs');
  const book = new ExcelJS.Workbook();
  const response = await fetch(assets + 'template.xlsx');
  if (!response.ok) throw new Error('Question export template unavailable');
  await book.xlsx.load(await response.arrayBuffer());
  const sheet = book.worksheets[0];
  questions.forEach((q, index) => {
    const follows = q.followups ?? [];
    const entry = (date: string, content: string) => '(' + date + '):' + content;
    const values = [index + 1, q.author, q.country, q.number, q.title, follows.length, q.status, q.created.slice(0,10),
      q.reply?.time, q.reply?.hours, entry(q.created,text(q.content)), q.reply && entry(q.reply.time,q.reply.content)];
    follows.forEach((f,i) => {
      sheet.getCell(1,13+2*i).value = '追问问题' + (i+1);
      sheet.getCell(1,14+2*i).value = '追问答复' + (i+1);
      values.push(entry(f.time,f.content), f.reply && entry(f.reply.time,f.reply.content));
    });
    sheet.getRow(index + 2).values = values;
  });
  download(new Blob([await book.xlsx.writeBuffer() as ArrayBuffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  }), '答疑信息_' + stamp() + '.xlsx');
}
async function appendQuestionReport(pdf: import('jspdf').jsPDF, q: RegulationQuestion, account: string) {
  const canvas = document.createElement('canvas');
  canvas.width = 1190;
  canvas.height = 1684;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(2,2);
  const images = await Promise.all(['cover','contents','header','statement'].map(async name => {
    const img = new Image();
    img.src = assets + name + '.jpg';
    await img.decode();
    return img;
  }));
  let page = 0;
  const timestamp = new Date().toLocaleString('zh-CN');
  function label(value: string, x: number, y: number, size=12, color='#181854') {
    ctx.fillStyle=color;
    ctx.font=size+'px sans-serif';
    ctx.fillText(value,x,y);
  }
  function finish(footer=true) {
    if (footer) {
      label(String(page),57,813,9);
      ctx.textAlign='right';
      label('ExportAccount:'+account+'|ExportTime:'+timestamp,538,813,9);
      ctx.textAlign='left';
    }
    if (page++) pdf.addPage();
    pdf.addImage(canvas,'JPEG',0,0,595,842);
  }
  const followups = q.followups ?? [];
  const hours = (q.reply?.hours ?? 0) + followups.reduce((n,f)=>n+(f.reply?.hours ?? 0),0);
  const date = (v:string)=>v.slice(0,10).replaceAll('-','/');
  ctx.drawImage(images[0],0,0,595,842);
  const last = followups.at(-1);
  label('统计周期: '+date(q.created)+'-'+date(last?.reply?.time || last?.time || q.reply?.time || q.created),27,479,11,'white');
  label('Q & A: 1',258,479,11,'white');
  label('工时: '+hours.toFixed(1),27,521,11,'white');
  label('涉及国家: 1',258,521,11,'white');
  finish(false);
  function lines(value:string,width:number) {
    const out:string[]=[];
    for (const paragraph of value.split('\n')) {
      let row='';
      for (const ch of paragraph) {
        if (row && ctx.measureText(row+ch).width>width) {out.push(row);row='';}
        row+=ch;
      }
      out.push(row);
    }
    return out;
  }
  ctx.drawImage(images[1],0,0,595,842);
  ctx.font='14px sans-serif';
  lines('1   '+q.title,440).forEach((v,i)=>label(v,58,181+19*i,14));
  label('2',529,181);
  finish();
  let y=82;
  function bodyPage() {
    ctx.fillStyle='white';ctx.fillRect(0,0,595,842);
    ctx.drawImage(images[2],300,12.5,250,50);
    y=82;
  }
  bodyPage();
  function block(title:string,value:string,shaded=false) {
    ctx.font='12px sans-serif';
    const rows=lines(value || '—',420);
    while(rows.length) {
      if(y>686) {finish();bodyPage();}
      const part=rows.splice(0,Math.max(1,Math.floor((770-y-60)/18)));
      const h=60+part.length*18;
      ctx.strokeStyle='#59b2e0';
      ctx.beginPath();ctx.roundRect(57,y+12,481,h-12,10);ctx.stroke();
      if(shaded){ctx.fillStyle='#c7e4f0';ctx.beginPath();ctx.roundRect(71,y+31,453,h-43,9);ctx.fill();}
      ctx.fillStyle='#56b1dc';ctx.beginPath();ctx.roundRect(78,y,100,28,6);ctx.fill();
      label(title,91,y+19,13,'white');
      part.forEach((line,i)=>label(line,95,y+51+i*18,12,'#20212a'));
      y+=h+20;
    }
  }
  block('基础信息',['区域/国家: '+q.country,'法规编号及版本: '+[q.number,q.version].filter(Boolean).join(' / '),'条款号: '+(q.clause||'—'),'创建时间: '+q.created.slice(0,10),'工时数: '+hours].join('\n'));
  block('主题',q.title,true);
  block('问题描述',text(q.content));
  block('答复内容',q.reply?.content || '暂无回复',true);
  followups.forEach((f,i)=>{block('追问 '+(i+1),f.content);block('追问答复 '+(i+1),f.reply?.content || '暂无回复',true);});
  block('附件清单',allFiles(q).map(f=>f.name).join('、'));
  finish();
  ctx.drawImage(images[3],0,0,595,842);
  finish();
}

export async function exportReport(q: RegulationQuestion, account: string) {
  await exportQuestionPdf([q], account);
}

async function exportQuestionPdf(questions: RegulationQuestion[], account: string) {
  const { jsPDF } = await import('jspdf');
  const pdf = new jsPDF({ unit: 'pt', format: [595, 842], compress: true });
  for (const [index, question] of questions.entries()) {
    if (index > 0) pdf.addPage();
    await appendQuestionReport(pdf, question, account);
  }
  pdf.save('法规答疑_' + stamp() + '.pdf');
}

export async function exportQuestionList(questions: RegulationQuestion[], format: 'Excel' | 'PDF', account: string) {
  if (!questions.length) return;
  if (format === 'Excel') await exportQuestionWorkbook(questions);
  else await exportQuestionPdf(questions, account);
}
