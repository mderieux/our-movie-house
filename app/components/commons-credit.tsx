type Credit={url:string;source:string;filename:string;license:string;license_url:string;author:string;notes?:string};
export function validCommonsCredit(value:unknown,url:string|null|undefined):value is Credit{
 if(!value||typeof value!=="object"||!url)return false;const c=value as Partial<Credit>;
 return c.url===url&&typeof c.source==="string"&&/^https:\/\/commons\.wikimedia\.org\/wiki\/File(?:%3A|:)/.test(c.source)&&typeof c.license_url==="string"&&/^https:\/\/creativecommons\.org\/(?:licenses\/by(?:-sa)?\/(?:2\.[05]|[34]\.0)\/|publicdomain\/(?:zero|mark)\/1\.0\/)$/.test(c.license_url)&&typeof c.filename==="string"&&typeof c.author==="string"&&typeof c.license==="string";
}
export default function CommonsCredit({credit,url,displayGrayscale=false}:{credit:unknown;url:string|null|undefined;displayGrayscale?:boolean}){
 if(url==="https://www.ourmoviehouse.com/posters/the-black-swan-1942-generated.webp")return <p className="omh-image-credit">Original AI-generated illustrative artwork, created for Our Movie House. Not the original 1942 theatrical poster.</p>;
 if(!validCommonsCredit(credit,url))return null;
 return <p className="omh-image-credit">Image: <a href={credit.source}>{credit.filename.replace(/^File:/,"")}</a> · {credit.author} · <a href={credit.license_url}>{credit.license}</a> · Display may be resized or cropped to fit.{displayGrayscale?" Portrait displayed in grayscale; original source image is unchanged.":""}{credit.license.startsWith("CC BY-SA")?" Displayed adaptations of this image are offered under the same license.":""}{credit.notes?" "+credit.notes:""}</p>;
}
