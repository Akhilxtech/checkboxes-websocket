import "dotenv/config"
import http from 'node:http'
import express from "express"
import path from "node:path";
import {Server,Socket} from "socket.io"
import { publisher, subscriber,redis } from "./redis-connection.js";
import { channel } from "node:diagnostics_channel";

const CHECKBOX_SIZE=1000;
const CHECKBOX_STATE_KEY='checkbox-state'


async function main(){
    const app=express();
    const server=http.createServer(app);
    const port=process.env.PORT || 8080;
    const io=new Server();


    

    io.attach(server);


        // socket io handlers
    io.on('connection',(socket)=>{
        console.log(`socket connected id: ${socket.id}`);
                 
        socket.on('client:checkbox:change',async (data)=>{
            console.log("data:", data);
            
            // io.emit('server:checkbox:change',data)
            // state.checkboxes[data.idx]=data.checked;


            const existingState=await redis.get(CHECKBOX_STATE_KEY);

            if(existingState){
                const remoteData= JSON.parse(existingState);
                remoteData[data.idx]=data.checked;
                redis.set(CHECKBOX_STATE_KEY,JSON.stringify(remoteData));
            }
            else{
                redis.set(CHECKBOX_STATE_KEY,JSON.stringify(new Array(CHECKBOX_SIZE).fill(false)))
            }

            await publisher.publish('internal-server:checkbox:changed',JSON.stringify(data));
        })
    })

    await subscriber.subscribe('internal-server:checkbox:changed');
    subscriber.on('message',(channel,message)=>{

        if(channel==='internal-server:checkbox:changed'){
            const {idx,checked}=JSON.parse(message);
            io.emit('server:checkbox:change',{idx,checked})         


        }
    })

      
        
    

   


    // express handlers
    app.use(express.static(path.resolve('./public')))

    app.get("/health",(req,res)=>{
        res.json({
            "message": "server is healthy"
        })
    })

    app.get("/checkboxes",async (req,res)=>{
        const existingState=await redis.get(CHECKBOX_STATE_KEY);
        if(existingState){
            const remoteData= JSON.parse(existingState);
            return res.json({checkboxes:remoteData});
        }
        else{
            return res.json({checkboxes: new Array(CHECKBOX_SIZE).fill(false)})
        }

    })

    server.listen(port,(req,res)=>{
        console.log(`server is running on port ${port}`)
    })
}

main()