export class RequestTooLarge extends Error {}
export async function boundedJson(request:Request,limit:number):Promise<unknown>{
  const length=request.headers.get("content-length");
  if(length&&Number(length)>limit)throw new RequestTooLarge("Request too large");
  if(!request.body)throw Error("Missing body");
  const reader=request.body.getReader(),decoder=new TextDecoder("utf-8",{fatal:true});
  let total=0,raw="";
  try{
    for(;;){
      const {done,value}=await reader.read();if(done)break;
      total+=value.byteLength;if(total>limit){await reader.cancel();throw new RequestTooLarge("Request too large");}
      raw+=decoder.decode(value,{stream:true});
    }
    return JSON.parse(raw+decoder.decode());
  }finally{reader.releaseLock();}
}
