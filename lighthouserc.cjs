module.exports={
 ci:{
  collect:{
   startServerCommand:'node tests/lighthouse-server.mjs',
   startServerReadyPattern:'Lighthouse fixture ready',
   url:['http://127.0.0.1:4177/','http://127.0.0.1:4177/login'],
   numberOfRuns:3,
   settings:{chromeFlags:'--no-sandbox',onlyCategories:['performance','accessibility','best-practices','seo']}
  },
  assert:{assertions:{
   'categories:performance':['warn',{minScore:0.85}],
   'categories:accessibility':['warn',{minScore:0.9}],
   'largest-contentful-paint':['warn',{maxNumericValue:2500}],
   'cumulative-layout-shift':['warn',{maxNumericValue:0.1}]
  }},
  upload:{target:'filesystem',outputDir:'artifacts/lighthouse'}
 }
}
