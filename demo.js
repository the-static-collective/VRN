/* Fictional offers only; neither owners nor availability are real. */
(function(root){
const data={
 resources:[
 {id:"drawings",owner:"Archive",name:"Machine drawings",capacity:10,reserve:0,unit:"reference access"},
 {id:"design-hours",owner:"Designer",name:"Design time",capacity:4,reserve:1,unit:"hour"},
 {id:"metal",owner:"Materials desk",name:"Aluminum blanks",capacity:3,reserve:1,unit:"blank"},
 {id:"shop",owner:"Workshop",name:"Shared machine and operator time",capacity:4,reserve:1,unit:"hour"},
 {id:"backup-shop",owner:"Second workshop",name:"Alternative machine time",capacity:3,reserve:0,unit:"hour"},
 {id:"compute",owner:"Compute desk",name:"Available compute",capacity:8,reserve:2,unit:"hour"},
 {id:"storage",owner:"Archive",name:"Preservation capacity",capacity:16,reserve:4,unit:"GiB"},
 {id:"delivery",owner:"Courier",name:"Delivery capacity",capacity:4,reserve:0,unit:"trip"},
 {id:"pantry",owner:"Household pantry",name:"Voluntarily offered food",capacity:5,reserve:2,unit:"meal"}
 ],
 offers:[
 {id:"find-drawing",resource:"drawings",domain:"VKN",name:"Find the drawing",capability:"drawing",terms:"gift",cents:0,available:true,provision:false},
 {id:"design",resource:"design-hours",domain:"VKN",name:"Prepare a replacement drawing",capability:"design",terms:"priced",cents:1000,available:true,provision:false},
 {id:"blank",resource:"metal",domain:"VWN",name:"Supply a blank",capability:"material",terms:"priced",cents:500,available:true,provision:false},
 {id:"machine",resource:"shop",domain:"VWN",name:"Machine a part",capability:"fabricate",terms:"priced",cents:1500,available:true,provision:false},
 {id:"inspect",resource:"shop",domain:"VWN",name:"Inspect the part",capability:"inspection",terms:"gift",cents:0,available:true,provision:false},
 {id:"backup-machine",resource:"backup-shop",domain:"VWN",name:"Alternative fabrication",capability:"fabricate",terms:"priced",cents:2000,available:true,provision:false},
 {id:"backup-inspect",resource:"backup-shop",domain:"VWN",name:"Alternative inspection",capability:"inspection",terms:"priced",cents:500,available:true,provision:false},
 {id:"render",resource:"compute",domain:"VCN",name:"Compute a rendering",capability:"compute",terms:"gift",cents:0,available:true,provision:false},
 {id:"store",resource:"storage",domain:"VSN",name:"Keep a project copy",capability:"preserve",terms:"gift",cents:0,available:true,provision:false},
 {id:"deliver",resource:"delivery",domain:"VEN",name:"Carry a finished part",capability:"delivery",terms:"priced",cents:600,available:true,provision:false},
 {id:"food",resource:"pantry",domain:"VHN",name:"Offer a meal without debt",capability:"meal",terms:"gift",cents:0,available:true,provision:true}
 ],
 recipes:[
 {id:"repair",name:"Repair a machine",intent:"make replacement part repair workshop broken machine",provision:false,needs:[{capability:"drawing",units:1},{capability:"design",units:1},{capability:"material",units:1},{capability:"fabricate",units:2},{capability:"inspection",units:1}]},
 {id:"digital",name:"Make and preserve a digital model",intent:"render compute digital model preserve storage",provision:false,needs:[{capability:"design",units:1},{capability:"compute",units:2},{capability:"preserve",units:2}]},
 {id:"delivery",name:"Deliver a finished part",intent:"transport deliver exchange courier",provision:false,needs:[{capability:"delivery",units:1}]},
 {id:"meal",name:"Find a meal",intent:"food meal hunger household help provision",provision:true,needs:[{capability:"meal",units:1}]}
 ]};
if(typeof module!=="undefined"&&module.exports)module.exports=data;else root.VRN_DEMO=data;
})(globalThis);
