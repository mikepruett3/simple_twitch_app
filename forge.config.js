'use strict';

const path = require('node:path');

const iconBase = path.join(__dirname, 'images', 'Twitch');
const linuxIcons = {
  '16x16':   './build/icons/16x16.png',
  '32x32':   './build/icons/32x32.png',
  '48x48':   './build/icons/48x48.png',
  '64x64':   './build/icons/64x64.png',
  '128x128': './build/icons/128x128.png',
  '256x256': './build/icons/256x256.png',
  '512x512': './build/icons/512x512.png',
};

module.exports = {
  packagerConfig: {
    asar: true,
    extraResource: [
      "./extensions/"
    ],
    executableName: 'simple_twitch_app',
    icon: iconBase,
    ignore: [
      /^\/build(?:\/|$)/,
    ]
  },
  rebuildConfig: {},
  makers: [
    {
      name: '@electron-forge/maker-squirrel',
      config: {
        name: 'simple_twitch_app',
        iconUrl: 'https://raw.githubusercontent.com/mikepruett3/simple_twitch_app/main/images/Twitch.ico',
        setupIcon: path.join(__dirname, 'images', 'Twitch.ico'),
        noMsi: true
      },
    },
    {
      name: '@electron-forge/maker-zip',
      platforms: ['darwin'],
      config: {
        icon: path.join(__dirname, 'images', 'Twitch.icns')
      },
    },
    {
      name: '@electron-forge/maker-deb',
      config: {
        icon: linuxIcons,
      },
    },
    {
      name: '@electron-forge/maker-rpm',
      config: {
        icon: linuxIcons,
      },
    },
    {
      name: '@reforged/maker-appimage',
      platforms: ['linux'],
      config: {
        options: {
          bin: 'simple_twitch_app',
          icon: linuxIcons,
          categories: ['Network'],
        },
      },
    },
  ],
  publishers: [
    {
      name: '@electron-forge/publisher-github',
      config: {
        repository: {
          owner: 'mikepruett3',
          name: 'simple_twitch_app'
        }
      }
    }
  ],
  plugins: [
    {
      name: '@electron-forge/plugin-auto-unpack-natives',
      config: {},
    },
  ],
};
