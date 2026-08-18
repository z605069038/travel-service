export const createStreamResponse = (res) => {
  // 设置响应头
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");

  return {
    send:(data)=>{
        try{
            res.write(`data: ${JSON.stringify(data)}\n\n`);
        }catch(error){
            console.error("写入响应流失败：", error);
        }
    },
    end:()=>{
        try{
            res.write(`event: end\ndata: {"done":true}\n\n`);
            res.end();
        }catch(error){
            console.error("写入响应流失败：", error);
        }
    },
    error:(error)=>{
        try{
            res.write(`data: ${JSON.stringify({error: error.message})}\n\n`);
        }catch(error){
            console.error("写入响应流失败：", error);
        }
    },
    abort:()=>{
        try{
            res.write('event: abort\ndata: {"aborted":true}\n\n');
            res.end();
        }catch(error){
            console.error("写入响应流失败：", error);
        }
    }
  }
};