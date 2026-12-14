import { defineConfig } from 'vite';
// data e hora do build, mostradas no rodapé do painel para conferir a versão
const agora=new Date(Date.now()-3*3600e3).toISOString();
export default defineConfig({ define: { __BUILD__: JSON.stringify(agora.slice(8,10)+'/'+agora.slice(5,7)+' '+agora.slice(11,16)) } });
