import "dotenv/config"
import http from 'node:http'
import express from "express"
import path from "node:path";
import {Server,Socket} from "socket.io"

async function main(){
    const app=express();
    const server=http.createServer(app);
    const port=process.env.PORT || 8080;
    const io=new Server();
    

    io.attach(server);
    // socket io handlers
    io.on('connection',(socket)=>{
        console.log(`socket connected id: ${socket.id}`);
     
        socket.on('client:checkbox:clicked',(data)=>{
            io.emit('client:checkbox:clicked',data)
        })
    })
      
        
    

   


    // express handlers
    app.use(express.static(path.resolve('./public')))

    app.get("/health",(req,res)=>{
        res.json({
            "message": "server is healthy"
        })
    })

    server.listen(port,(req,res)=>{
        console.log(`server is running on port ${port}`)
    })
}

main()