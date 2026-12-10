// Company names are optional for older product records and backups.
export const cleanCompany = value => typeof value === 'string' ? value.trim().replace(/\s+/g,' ') : '';
export const companyKey = value => cleanCompany(value).toLowerCase();
export const ALL_COMPANIES = 'all';
export const NO_COMPANY = 'none';
export const NEW_COMPANY = 'new';
export const companyValue = value => companyKey(value) ? 'company:'+companyKey(value) : NO_COMPANY;
export function companyNames(db) {
 const names = new Map();
 for(const raw of [...(db.companies || []),...db.products.map(p=>p.company),...(db.purchases||[]).map(p=>p.company)]) {
  const name=cleanCompany(raw), key=companyKey(name);
  if(key&&!names.has(key))names.set(key,name);
 }
 return [...names.values()].sort((a,b)=>a.localeCompare(b,'en',{sensitivity:'base'}));
}
export function assignCompany(db, selection, custom) {
 if(selection===NO_COMPANY || !selection)return '';
 const names=companyNames(db);
 let name;
 if(selection===NEW_COMPANY){name=cleanCompany(custom);if(!name||name.length>100)throw Error('Enter a company name (1–100 characters).');name=names.find(n=>companyKey(n)===companyKey(name))||name;}
 else {name=names.find(n=>companyValue(n)===selection);if(!name)throw Error('Company not found. Reopen the product form.');}
 db.companies=[...new Set([...names,name])];
 return name;
}
export const matchesCompany=(product,filter)=>filter===ALL_COMPANIES||companyValue(product.company)===filter;
export const matchesProduct=(product,search)=>[product.name,product.company,product.category,product.size].some(v=>String(v??'').toLowerCase().includes(String(search??'').trim().toLowerCase()));
