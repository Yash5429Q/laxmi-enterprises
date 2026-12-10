export interface Product { id:string; name:string; category:string; company?:string; unit:string; size:string; barcode:string; cost:number; price:number; stock:number; pack:number; expiry:string; archived?:boolean }
export interface CartLine extends Product { qty:number; rate:number; factor:number; returned?:number }
export interface Payment { date:string; amount:number }
export interface Bill { id:string; number:string; date:string; customer:string; method:string; paid:number; subtotal:number; discount:number; total:number; items:CartLine[]; payments:Payment[]; refunded?:number; returnCost?:number }
export interface Person { id:string; name:string; phone:string }
export interface Expense { id:string; name:string; amount:number; date:string }
export interface Purchase { id:string; name:string; company?:string; supplier:string; qty:number; total:number; date:string }
export interface SaleReturn { bill:string; name:string; qty:number; amount:number }
export interface Settings { name:string; address:string; phone:string; theme:string; language:string; template:string; paper:string }
export interface Database { products:Product[]; companies?:string[]; bills:Bill[]; customers:Person[]; suppliers:Person[]; purchases:Purchase[]; returns:SaleReturn[]; expenses:Expense[]; settings:Settings }
export interface Draft { customer:string; discount:number|string; method:string; paid:number|string }
