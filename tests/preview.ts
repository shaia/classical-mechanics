import {preview} from 'astro'
export default async function setup(){
 const port=Number(process.env.E2E_PORT??4367)
 const server=await preview({server:{port,host:'localhost'},logLevel:'silent'})
 if(server.port!==port){
   await server.stop()
   throw new Error('פורט הבדיקה תפוס')
 }
 return ()=>server.stop()
}
