import React,{useId} from "react";

const faceShape="M180 69 C124 67 94 102 91 158 C87 203 100 262 121 298 C137 325 162 343 180 344 C198 343 223 325 239 298 C260 262 273 203 269 158 C266 102 236 67 180 69Z";
const faceRegions={
  forehead:{d:"M139 123 Q180 103 221 123 M146 135 Q180 120 214 135"},
  browCenter:{d:"M176 165 Q180 154 184 165"},
  brows:{d:"M112 167 Q134 153 155 166 M205 166 Q226 153 248 167"},
  eyes:{d:"M112 187 Q134 172 155 187 Q134 201 112 187 M205 187 Q226 172 248 187 Q226 201 205 187"},
  nose:{d:"M171 182 Q168 208 158 225 Q155 233 167 236 M189 182 Q192 208 202 225 Q205 233 193 236 M167 232 Q180 248 193 232"},
  noseTip:{d:"M169 228 Q180 223 191 228 Q191 239 180 240 Q169 239 169 228Z",fill:true},
  noseWings:{d:"M166 223 Q155 222 156 231 Q158 239 169 236 M194 223 Q205 222 204 231 Q202 239 191 236"},
  cheeks:{d:"M106 217 Q129 201 151 216 Q131 238 111 231Z M254 217 Q231 201 209 216 Q229 238 249 231Z",fill:true},
  lips:{d:"M150 270 Q165 269 174 263 Q180 268 186 263 Q195 269 210 270 Q180 291 150 270Z",fill:true},
  chin:{d:"M151 316 Q180 330 209 316 M164 309 Q180 304 196 309"},
  balance:{d:"M113 149H247 M105 245H255",dashed:true},
  peaks:{d:"M180 119v8 M180 229v8 M125 217v8 M235 217v8 M180 315v8"}
};
const palmShape="M126 361 C122 316 110 289 84 268 L46 233 C35 223 41 204 54 205 C62 205 72 210 95 226 Q110 194 116 120 L124 63 C126 48 135 40 147 43 C157 46 161 55 161 71 L160 164 L174 36 C176 23 186 17 197 21 C208 25 212 34 211 50 L205 166 L228 65 C231 53 241 47 251 52 C261 57 263 68 260 81 L243 179 L267 111 C271 101 281 98 289 103 C298 108 299 120 294 132 L273 208 C264 239 267 280 244 311 Q229 333 227 361 Z";
const palmRegions={
  life:{d:"M136 208 Q101 249 132 314 Q144 329 154 335"},
  head:{d:"M136 208 Q167 210 191 225 Q218 245 248 254"},
  heart:{d:"M131 178 Q158 199 193 194 Q228 194 263 178"},
  fate:{d:"M178 329 Q179 282 186 243 Q189 225 186 197"},
  sun:{d:"M218 244 Q221 217 224 199"},
  mercury:{d:"M232 285 Q241 261 249 222"},
  marriage:{d:"M251 210 Q263 208 269 205"},
  crossings:{d:"M130 218 Q127 211 136 208 Q144 207 150 211 M128 208 Q134 201 142 206"},
  mounts:{d:"M111 252 Q121 238 133 256 M200 179 Q211 164 221 175",dashed:true}
};

export function PhotoConsultationFigure({kind,regions,hand}){
  const id=useId(),palm=kind==="palm",marks=palm?palmRegions:faceRegions;
  const baseMarks=(palm?["life","head","heart","fate","sun"]:["brows","eyes","nose","lips"])
    .map(key=><path d={marks[key].d} key={key}/>);
  return <svg className="photo-story-figure" viewBox="0 0 360 405" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id={id+"surface"} x1="0%" y1="0%" x2="100%" y2="90%">
        <stop stopColor={palm?"#3c4656":"#514438"}/><stop offset=".49" stopColor={palm?"#252c3d":"#362c28"}/>
        <stop offset="1" stopColor={palm?"#161b28":"#1c1719"}/>
      </linearGradient>
      <radialGradient id={id+"aura"}><stop stopColor={palm?"#476c9a":"#9a6a36"} stopOpacity=".22"/>
        <stop offset="1" stopColor={palm?"#476c9a":"#9a6a36"} stopOpacity="0"/></radialGradient>
      <linearGradient id={id+"rim"} x2="100%" y2="100%">
        <stop stopColor="#d4b183" stopOpacity=".68"/><stop offset="1" stopColor="#8b6d5d" stopOpacity=".39"/>
      </linearGradient>
    </defs>
    <ellipse cx="180" cy="202" rx="173" ry="195" fill={"url(#"+id+"aura)"}/>
    <g fill="none" stroke="#dcb581" strokeOpacity=".23">
      <ellipse cx="180" cy="201" rx="147" ry="176"/><ellipse cx="180" cy="201" rx="155" ry="186" strokeDasharray="1 7"/>
      <path d="M180 11v15 M180 376v15 M20 201h14 M326 201h14"/>
    </g>
    <g fill="#e1b97b" opacity=".7"><path d="M180 3l4 7-4 7-4-7z M180 384l4 7-4 7-4-7z"/></g>
    <g transform={palm&&hand==="left"?"translate(360 0) scale(-1 1)":undefined}>
      {!palm&&<path d="M94 169 Q71 157 77 188 Q80 211 96 217 M266 169 Q289 157 283 188 Q280 211 264 217 M134 319 Q130 347 112 357 M226 319 Q230 347 248 357" fill="none" stroke="#b18d71" strokeOpacity=".42"/>}
      <path d={palm?palmShape:faceShape} fill={"url(#"+id+"surface)"} stroke={"url(#"+id+"rim)"} strokeWidth="1.5"/>
      {!palm&&<g className="photo-story-engraving">
        <path d="M113 136 Q133 96 180 94 Q227 96 247 136 M104 150 Q180 134 256 150 M152 296 Q180 305 208 296 M146 258 Q134 248 130 238 M214 258 Q226 248 230 238 M178 247v11 M182 247v11"/>
        <path d="M103 206 Q124 200 150 212 M257 206 Q236 200 210 212 M116 250 Q128 277 142 289 M244 250 Q232 277 218 289"/>
        <circle cx="134" cy="187" r="5"/><circle cx="226" cy="187" r="5"/>
      </g>}
      {palm&&<path className="photo-story-engraving" d="M90 239 Q121 247 126 280 M124 293 Q147 308 160 314 M139 82l9 1 M184 76l13 1 M236 94l10 3 M269 143l10 3 M208 285 Q224 280 236 267 M150 347 Q178 352 210 346"/>}
      <g className="photo-story-base-lines">{baseMarks}</g>
      {regions.map(key=>marks[key]&&<path key={key} data-region={key} className="photo-story-highlight" data-fill={marks[key].fill||undefined}
        strokeDasharray={marks[key].dashed?"5 5":undefined} d={marks[key].d}/>)}
    </g>
  </svg>;
}
