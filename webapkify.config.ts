import type { WebAPKifyConfig } from 'webapkify'

export default {
  appName: 'mStore',
  appId: 'com.mstore',
  webDir: '.',
  icon: './icons/icon-512.png',
  clearTextDomains: ['mstore.vercel.app'],
  signing: false,
} satisfies WebAPKifyConfig
