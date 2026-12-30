import type {MetadataRoute} from 'next';
export default function manifest():MetadataRoute.Manifest{
 return {name:'P.E.M — Monarcas',short_name:'P.E.M',start_url:'/',display:'standalone',background_color:'#10161b',theme_color:'#10161b',icons:[192,512].map(size=>({src:'/pem-'+size+'.png',sizes:size+'x'+size,type:'image/png'}))};
}
