import {PDFDocument,rgb,StandardFonts} from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import fontData from './certificate-font.json' with {type:'json'};
import type {Progress} from './learning.ts';
export async function certificatePdf(c:NonNullable<Progress['certificate']>){
 const pdf=await PDFDocument.create();pdf.registerFontkit(fontkit);const font=await pdf.embedFont(Uint8Array.from(atob(fontData),v=>v.charCodeAt(0)),{subset:true}),title=await pdf.embedFont(StandardFonts.TimesRomanBold);const p=pdf.addPage([842,595]);const navy=rgb(.08,.22,.3),gold=rgb(.7,.54,.21);
 p.drawRectangle({x:20,y:20,width:802,height:555,borderWidth:3,borderColor:navy});p.drawRectangle({x:29,y:29,width:784,height:537,borderWidth:1,borderColor:gold});
 function line(text:string,y:number,size=14,f=font){p.drawText(text,{x:(842-f.widthOfTextAtSize(text,size))/2,y,size,font:f,color:navy});}
 line('Kazakh National Women’s Teacher Training University',530,17);line('Department of Practical Foreign Language',505,12);line('CERTIFICATE',446,39,title);line('OF COURSE COMPLETION',418,17);line('This certifies that',378,14);
 let nameSize=30;while(font.widthOfTextAtSize(c.name,nameSize)>740&&nameSize>10)nameSize--;line(c.name,330,nameSize);
 line('has successfully completed English Room · Elementary',286,16);line('15-lesson course and final grammar assessment',261,14);line(`Final result: ${c.score}/${c.total} (${Math.round(c.score/c.total*100)}%)`,213,23);line('Pass mark: 80% · Best passing final assessment result',187,12);
 line('Course authors',148,11);line('KEKILBAYEVA ZHAZIRA YEMBERGENOVNA',128,11);line('KOSANOVA AIGUL ABILKHANOVNA',111,11);line('Issued: '+new Date(c.issued).toLocaleDateString('en-GB',{timeZone:'Asia/Katmandu'}),77,11);line('Certificate ID: ER-'+c.id,54,9);return pdf.save();
}
