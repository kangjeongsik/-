// Versioned opt-in read view: historical reports without both markers remain unchanged.
export function annualHealthParts(section,mode){
 if(mode!=="ai"||section?.key!=="closing"||typeof section.body!=="string")return null;
 const m=/^건강운\s*[:：]\s*([^\n]+)\s*\n\s*\n\s*한 해의 마무리\s*[:：]\s*([\s\S]+)$/u.exec(section.body.trim());
 if(!m||!m[1].trim()||!m[2].trim()||/건강운\s*[:：]|한 해의 마무리\s*[:：]/u.test(m[1]+m[2]))return null;
 return {health:{key:"health",title:"건강운 · 일상의 리듬",body:m[1].trim()},closing:{...section,body:m[2].trim()}};
}