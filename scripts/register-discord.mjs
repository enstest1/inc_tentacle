// Creates or updates only Tentacle commands in the explicitly selected guild.
const {DISCORD_APP_ID,DISCORD_GUILD_ID,DISCORD_BOT_TOKEN}=process.env;
if(!/^\d+$/.test(DISCORD_APP_ID??"")||!/^\d+$/.test(DISCORD_GUILD_ID??"")||!DISCORD_BOT_TOKEN) throw Error("Set DISCORD_APP_ID, DISCORD_GUILD_ID, DISCORD_BOT_TOKEN in your environment.");
for(const name of ["tentacle","payout"]){
  const response=await fetch("https://discord.com/api/v10/applications/"+DISCORD_APP_ID+"/guilds/"+DISCORD_GUILD_ID+"/commands",{method:"POST",headers:{Authorization:"Bot "+DISCORD_BOT_TOKEN,"Content-Type":"application/json"},body:JSON.stringify({name,description:"Open Tentacle's wallet-approved payout planner",type:1,default_member_permissions:"32"})});
  if(!response.ok) throw Error("Discord command registration failed: "+response.status);
  console.log("Registered /"+name);
}
