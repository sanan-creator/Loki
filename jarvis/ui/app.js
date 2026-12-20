import { JarvisEngine } from '../core/engine.js';
import { InMemoryAuraAdapter } from '../core/adapter.js';
import { PermissionManager } from '../core/permissions.js';

const sampleTasks=[
 {id:'sample-1',title:'Ù…Ø·Ø§Ù„Ø¹Ù‡ Ø¯Ø±Ø³',date:new Date().toISOString().slice(0,10),time:'18:00',priority:'high',completed:false},
 {id:'sample-2',title:'Ù…Ø±ÙˆØ± Ø¨Ø±Ù†Ø§Ù…Ù‡ Ù‡ÙØªÚ¯ÛŒ',date:'2020-01-01',time:'10:00',priority:'normal',completed:false},
 {id:'sample-3',title:'ØªÙ…Ø±ÛŒÙ† Ù¾Ø±ÙˆÚ˜Ù‡',date:'',time:'',priority:'normal',completed:true}
];
const adapter=new InMemoryAuraAdapter({tasks:sampleTasks,routines:[{id:'routine-1',title:'Ù…Ø·Ø§Ù„Ø¹Ù‡ Ø±ÙˆØ²Ø§Ù†Ù‡'},{id:'routine-2',title:'Ù…Ø±ÙˆØ± Ø¨Ø±Ù†Ø§Ù…Ù‡'}]});
const permissions=new PermissionManager({confirm:async()=>window.confirm('Ø¢ÛŒØ§ Ø§Ù†Ø¬Ø§Ù… Ø§ÛŒÙ† ØªØºÛŒÛŒØ± Ø±Ø§ ØªØ£ÛŒÛŒØ¯ Ù…ÛŒâ€ŒÚ©Ù†ÛŒØŸ'),strongConfirm:async()=>window.confirm('Ø§ÛŒÙ† Ø¹Ù…Ù„ÛŒØ§Øª Ø­Ø³Ø§Ø³ Ø§Ø³Øª. Ø¢ÛŒØ§ Ù…Ø·Ù…Ø¦Ù†ÛŒØŸ')});
const engine=new JarvisEngine({adapter,permissions});
const chat=document.querySelector('#chat'),form=document.querySelector('#composer'),input=document.querySelector('#prompt'),pending=document.querySelector('#pending');
function bubble(text,role='bot'){const el=document.createElement('div');el.className=`message ${role}`;el.textContent=text;chat.append(el);chat.scrollTop=chat.scrollHeight;}
function showConfirmation(item){pending.replaceChildren();pending.hbudden=false;const label=document.createElement('div');label.textContent=item.text;pending.append(label);const yes=document.createElement('button');yes.textContent='ØªØ£ÛŒÛŒØ¯ Ùˆ Ø§Ø¬Ø±Ø¯';yes.addEventListener('click',async()=>{const result=await engine.confirm(item.confirmation.id);bubble(result.text);pending.hidden=true;});const no=document.createElement('button');no.textContent='Ù„ØºÙˆ‰ÎÛ›Ë˜Û\ÜÓ˜[YOIÜÙXÛÛ™\IÎÛ›Ë˜Y]™[\İ[™\Š	ØÛXÚÉË

OOØX˜›J[™Ú[™K˜Ø[˜Ù[
][K˜ÛÛ™š\›X][Û‹šY
K^
NÜ[™[™ËšY[]YNßJNÜ[™[™Ë˜\[™
Y\Ë›ÊNßB™›Ü›K˜Y]™[\İ[™\Š	ÜİX›Z]	Ë\Ş[˜ÈOOÙKœ™]™[Y˜][

NØÛÛœİ^Z[œ]˜[YKš[J
NÚYŠ]^
\™]\›Ú[œ]˜[YOIÉÎØX˜›J^	İ\Ù\‰ÊNØÛÛœİ™\ÜÛœÙOX]ØZ][™Ú[™Kœ™\ÜÛ™
^
NØX˜›J™\ÜÛœÙK^
NÚYŠ™\ÜÛœÙKœ[™[™Ê\ÚİĞÛÛ™š\›X][ÛŠ™\ÜÛœÙJNßJNÂ