// Web uygulamasıyla ortak kod (para, borç, tarih hesapları ve tipler) ../src altında.
// Metro'nun o klasörü de izlemesi için watchFolders'a ekliyoruz.
const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

const config = getDefaultConfig(__dirname);
config.watchFolders = [path.resolve(__dirname, '../src')];
module.exports = config;
