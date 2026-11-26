"use client";
import {Children,isValidElement,type ReactNode} from 'react';
import {DataTable} from '@cengiz/ui';
type ElementProps={children?:ReactNode};
const elements=(children:ReactNode)=>Children.toArray(children).filter(isValidElement<ElementProps>);
const label=(node:ReactNode):string=>typeof node==='string'||typeof node==='number'?String(node):elements(node).map(e=>label(e.props.children)).join(' ');
/** Preserves the cells and links of server-rendered read-only operational lists. */
export function AdminListTable({children,caption}:{children:ReactNode;caption:string}){
 const table=elements(children)[0];const parts=elements(table?.props.children);
 const header=parts.find(e=>e.type==='thead'),body=parts.find(e=>e.type==='tbody');
 const headings=elements(elements(header?.props.children)[0]?.props.children).map(e=>label(e.props.children));
 const rows=elements(body?.props.children).map((r,i)=>({id:String(r.key??i),cells:elements(r.props.children).map(c=>c.props.children)}));
 return <DataTable caption={caption} rows={rows} rowKey={r=>r.id} columns={headings.map((title,i)=>({id:String(i),title,cell:(r:typeof rows[number])=>r.cells[i]}))}/>;
}
