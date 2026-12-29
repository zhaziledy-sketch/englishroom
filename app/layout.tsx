import type { Metadata } from 'next';
import './globals.css';
import './design.css';
export const metadata:Metadata={title:"English Room · Interactive English Practice",description:"Interactive English lessons. Four skills, real conversations and clear progress. Kazakh National Women’s Teacher Training University.",icons:{icon:'/favicon.svg'}};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en"><body>{children}</body></html>;}
