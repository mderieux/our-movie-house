export const ownershipFormats=["4K UHD","Blu-ray","DVD","Digital","VHS","LaserDisc","HD DVD","Betamax","Other"] as const;
export type OwnedTitle={kind:"catalog"|"personal";film_id:string;title:string;release_year:number|null;edition_count:number;copy_count:number;formats:string[]};
export type OwnedEdition={kind:"catalog"|"personal";film_id:string;record_key:string;edition_id:string|null;format:string;edition:string|null;quantity:number;acquired_on:string|null;distributor:string|null;barcode:string|null;location:string|null;notes:string|null};
export type OwnershipStats={films:number;editions:number;copies:number;physical_copies:number};
export const uuidPattern=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
