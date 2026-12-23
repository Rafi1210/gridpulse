import { paths } from '../lib/markup'
export function Icon({ name }) {
  return (
    <svg
      aria-hidden="true"
      className="ic"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  )
}

export function Brand() {
  return (
    <button data-page="Overview" className="brand" aria-label="GridPulse home">
      <svg viewBox="0 0 36 36" fill="none" aria-hidden="true">
        <defs>
          <linearGradient
            id="brand"
            x1="2"
            y1="0"
            x2="30"
            y2="36"
            gradientUnits="userSpaceOnUse"
          >
            <stop stopColor="#547cff" />
            <stop offset="1" stopColor="#293acf" />
          </linearGradient>
        </defs>
        <rect width="36" height="36" rx="10.5" fill="url(#brand)" />
        <path d="M20 4 7 20H17L14 32 29 15H19Z" fill="white" />
        <path d="M7 20 19 15 17 20Z" fill="#b1daff" />
      </svg>
      GridPulse
    </button>
  )
}

export function ChargerArt() {
  return (
    <svg viewBox="0 0 270 220" className="scene" aria-hidden="true" fill="none">
      <defs>
        <linearGradient id="edge" x2="0.85" y2="0.4">
          <stop stopColor="#86c6ff" />
          <stop offset=".5" stopColor="#e5f1ff" />
          <stop offset="1" stopColor="#7d88ed" />
        </linearGradient>
        <linearGradient id="front" x1="0" x2="1" y2=".65">
          <stop stopColor="#d9e9ff" />
          <stop offset=".32" stopColor="#f5f9ff" />
          <stop offset="1" stopColor="#b3c8ff" />
        </linearGradient>
        <linearGradient id="side">
          <stop stopColor="#677ce0" />
          <stop offset="1" stopColor="#324493" />
        </linearGradient>
        <linearGradient id="glass" x2=".9" y2=".9">
          <stop stopColor="#243e86" />
          <stop offset=".54" stopColor="#10214d" />
          <stop offset="1" stopColor="#070f26" />
        </linearGradient>
        <linearGradient id="plate">
          <stop stopColor="#6ca4ff" />
          <stop offset=".5" stopColor="#3a60e8" />
          <stop offset="1" stopColor="#192e90" />
        </linearGradient>
        <linearGradient id="bolt" x2=".1" y2="1">
          <stop stopColor="#e6fcff" />
          <stop offset="1" stopColor="#5af0ff" />
        </linearGradient>
        <pattern id="grid" width="70" height="35" patternUnits="userSpaceOnUse">
          <path
            d="M0 17.5 35 0 70 17.5 35 35Z"
            stroke="#86a9ff"
            strokeWidth=".7"
            opacity=".29"
          />
        </pattern>
        <radialGradient id="halo">
          <stop stopColor="#517fff" stopOpacity=".82" />
          <stop offset="1" stopColor="#4651ef" stopOpacity="0" />
        </radialGradient>
        <filter id="bloom" x="-100%" y="-100%" width="300%" height="300%">
          <feGaussianBlur stdDeviation="3.5" />
        </filter>
      </defs>
      <ellipse cx="145" cy="123" rx="131" ry="106" fill="url(#halo)" />
      <path fill="url(#grid)" d="M-70 0h400v236H-70z" />
      <g stroke="#8aaeff" strokeWidth="1" opacity=".75">
        <path d="M129 147 75 120H44L-30 83M180 145 233 119V97L290 68M127 172 92 189H61L21 209M176 168 225 192H270M161 142 189 128V99L240 74" />
        <path d="M104 155 55 155 10 132M211 155 262 129H290" />
      </g>
      <g
        className="powerLines"
        stroke="#a1edff"
        strokeWidth="2.2"
        strokeLinecap="round"
      >
        <path pathLength="100" d="M-30 83 44 120H75L129 147" />
        <path pathLength="100" d="M290 68 233 97V119L180 145" />
        <path pathLength="100" d="M21 209 61 189H92L127 172" />
        <path pathLength="100" d="M176 168 225 192H270" />
      </g>
      <g fill="#b9ebff" className="lights">
        <circle cx="44" cy="120" r="2" />
        <circle cx="233" cy="97" r="2" />
        <circle cx="225" cy="192" r="2" />
        <circle cx="55" cy="155" r="2" />
        <circle cx="240" cy="74" r="2" />
        <circle cx="92" cy="189" r="2" />
      </g>
      <path
        d="M70 166 148 127 227 166 148 205Z"
        fill="#294ec6"
        stroke="#698cff"
        opacity=".68"
      />
      <path
        d="M79 158V166Q79 169 84 171L142 200Q148 203 154 200L212 171Q217 169 217 166V158"
        fill="url(#side)"
        stroke="#5d7bff"
      />
      <path
        d="M80 164 143 195Q148 198 153 195L216 164"
        stroke="#54e8ff"
        strokeWidth="3"
        filter="url(#bloom)"
      />
      <path
        d="M80 164 143 195Q148 198 153 195L216 164"
        stroke="#77eaff"
        strokeWidth="1.7"
      />
      <path
        d="M83 154 142 125Q148 122 154 125L213 154Q221 158 213 162L154 191Q148 194 142 191L83 162Q75 158 83 154Z"
        fill="url(#plate)"
        stroke="#96bdff"
        strokeWidth="1.2"
      />
      <path
        className="floorLight"
        d="M91 158 148 130 205 158 148 186Z"
        stroke="#b1d0ff"
        opacity=".58"
      />
      <ellipse
        cx="150"
        cy="158"
        rx="39"
        ry="14"
        fill="#122678"
        opacity=".8"
        filter="url(#bloom)"
      />
      <path
        d="M111 153V146L153 130 184 146V153L139 175Z"
        fill="#101e4e"
        stroke="#91aaff"
      />
      <path d="M111 146 155 124 184 146 139 168Z" fill="#435b9e" />
      <path
        d="M117 144V54Q117 47 124 43L158 26Q163 23 168 26L184 34 139 163Z"
        fill="url(#edge)"
      />
      <path
        d="M117 55Q117 48 123 48L140 57 139 164 117 153Z"
        fill="url(#side)"
      />
      <path
        d="M139 164V64Q139 57 145 54L179 37Q186 34 186 42V141Z"
        fill="url(#front)"
        stroke="#e5f4ff"
        strokeWidth="1.5"
      />
      <path
        d="M142 116V65Q142 60 146 58L178 42Q183 39 183 45V96Z"
        fill="url(#glass)"
      />
      <path d="M144 75 181 56V65L144 84Z" fill="#6995ee" opacity=".12" />
      <path
        id="flash"
        d="M167 56 152 83 162 78 157 96 174 67 164 72Z"
        fill="url(#bolt)"
      />
      <use className="lightFlash" href="#flash" filter="url(#bloom)" />
      <path
        d="M153 119 172 109"
        stroke="#0e2057"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <path
        className="chargeLine"
        pathLength="100"
        d="M153 119 170 110"
        stroke="#58f0cd"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M149 139 175 126M149 142 175 129M149 145 175 132"
        stroke="#6476ad"
        strokeWidth="1"
      />
      <path
        d="M121 64 133 70M121 67 133 73M121 70 133 76M121 73 133 79"
        stroke="#162960"
        strokeWidth="1.4"
      />
      <path
        d="M126 91C94 70 91 103 94 126S107 164 117 151Q122 146 120 118"
        stroke="#081638"
        strokeWidth="6"
      />
      <path
        d="M126 89C94 68 91 103 94 126S107 164 117 151Q122 146 120 118"
        stroke="#8bacfa"
        strokeWidth="1.2"
      />
      <path
        d="M126 92V103L119 126 113 122 117 101 110 94 113 85Z"
        fill="#122252"
        stroke="#a4caff"
      />
      <path d="M113 87 124 93V101L118 98 111 92Z" fill="#8dacf6" />
      <path
        d="M186 72C208 59 207 99 206 118Q204 153 187 134"
        stroke="#091431"
        strokeWidth="5"
      />
      <path
        d="M186 70C208 57 207 99 206 118Q204 151 187 133"
        stroke="#92aaef"
        strokeWidth="1"
      />
    </svg>
  )
}
