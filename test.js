const mongoose = require('mongoose');

const uri = 'mongodb://admin:admin123@ac-e3w27k7-shard-00-00.wkmvhhv.mongodb.net:27017/bedsheets_and_more?replicaSet=atlas-hg21p3-shard-0&authSource=admin';

mongoose.connect(uri, {
  serverSelectionTimeoutMS: 15000,
  family: 4,
  tls: true
})
.then(() => console.log('CONNECTED!'))
.catch(err => console.log('FAILED:', err.message));