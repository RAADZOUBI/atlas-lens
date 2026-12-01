// the Mapbox token for tests comes from the environment, never from the repo:
//   export MBT=$(curl -s https://atlas-lens.replit.app | grep -o "pk\.eyJ[A-Za-z0-9._-]*" | head -1)
const t=process.env.MBT||'';
if(!t){console.log('set MBT to the Mapbox token first (see HANDOFF.md, Testing)');process.exit(1)}
module.exports=t;
