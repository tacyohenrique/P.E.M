import {defineConfig} from '@playwright/test';
import {CHAVES,PORTAS,SERVICOS} from './tests/e2e/ambiente';
// `publico`: site sem nenhuma chave, como na demonstração. `contas`: site ligado a serviços de mentira (tests/e2e/servicos-falsos.ts).
const contas=/contas\/.*\.spec\.ts/,site=`http://localhost:${PORTAS.site}`;
export default defineConfig({testDir:'./tests/e2e',fullyParallel:false,workers:1,expect:{timeout:10000},
 use:{browserName:'chromium',channel:process.env.CI?undefined:'msedge',actionTimeout:10000,navigationTimeout:15000},
 projects:[{name:'publico',testIgnore:contas,use:{baseURL:process.env.PEM_TEST_URL||'http://localhost:4180'}},
  ...(process.env.CI?[{name:'contas',testMatch:contas,use:{baseURL:site}}]:[])],
 webServer:process.env.CI?[
  {command:'npm start',url:'http://localhost:4180',reuseExistingServer:false},
  {command:'npx tsx tests/e2e/servicos-falsos.ts',url:`${SERVICOS}/controle`,reuseExistingServer:false},
  {command:`npx next start --port ${PORTAS.site}`,url:site,reuseExistingServer:false,env:CHAVES},
 ]:undefined});
