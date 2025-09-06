import fastify from 'fastify';
import ws from '@fastify/websocket';
import cors from '@fastify/cors';
import xx from '@utils/hash';

const __PORT = 9532;

// initialize hashing before doing anything else
xx.init();

const server = fastify({
    logger: false,
    requestTimeout: 5000,
    onProtoPoisoning: 'remove',
    onConstructorPoisoning: 'remove',
    caseSensitive: true,
    ignoreDuplicateSlashes: true,
});



server.register(ws, {

});
server.register(cors, {
    origin: ['https://012678.xyz', 'https://tutien.012678.xyz', 'https://localhost:9533'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    methods: ['GET', 'POST', 'DELETE', 'PUT', 'PATCH'],
    credentials: true,
});

server.get('/svr', {websocket: true}, (socket, req)=>{

});


server.listen({
    port: __PORT
})
