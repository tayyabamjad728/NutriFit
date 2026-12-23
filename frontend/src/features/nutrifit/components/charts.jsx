import { ResponsiveContainer, AreaChart, Area, BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
export function HealthChart({data,dataKey='weight',type='area',color='primary',domain,unit=''}) {
 const common={data,margin:{top:10,right:6,left:-25,bottom:0}};
 const axes=[<CartesianGrid key="grid" stroke="var(--border)" vertical={false} strokeDasharray="3 4"/>,<XAxis key="x" dataKey="day" axisLine={false} tickLine={false} dy={7}/>,<YAxis key="y" axisLine={false} tickLine={false} domain={domain||['auto','auto']}/>,<Tooltip key="tooltip" content={<ChartTooltip unit={unit}/>}/>];
 const stroke=`var(--${color})`;
 return <div className="chart"><ResponsiveContainer width="100%" height="100%">{type==='bar'?<BarChart {...common}>{axes}<Bar dataKey={dataKey} fill={stroke} radius={[4,4,0,0]} maxBarSize={30}/></BarChart>:type==='line'?<LineChart {...common}>{axes}<Line dataKey={dataKey} stroke={stroke} strokeWidth={2.5} dot={{r:3,fill:stroke}}/></LineChart>:<AreaChart {...common}>{axes}<Area dataKey={dataKey} type="monotone" stroke={stroke} fill="var(--secondary)" strokeWidth={2.5} fillOpacity={.65}/></AreaChart>}</ResponsiveContainer></div>;
}
function ChartTooltip({active,payload,label,unit}) { if(!active||!payload?.length)return null;return <div className="rounded-md border border-border bg-card px-3 py-2 text-xs shadow-sm"><p className="font-medium">{label}</p><p className="mt-1 text-primary">{payload[0]?.value} {unit}</p></div>; }
