interface WorkflowDiagramSvgProps {
  step: 0 | 1 | 2 | 3;
  className?: string;
}

export function WorkflowDiagramSvg({
  step,
  className = '',
}: WorkflowDiagramSvgProps) {
  return (
    <div
      className={`relative overflow-hidden rounded-2xl border border-[#DCE4F0] bg-[#0A1633] ${className}`}
    >
      <svg
        viewBox="0 0 640 420"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-hidden="true"
        className="h-full w-full"
      >
        <defs>
          <pattern
            id="wf-grid"
            width="32"
            height="32"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M 32 0 L 0 0 0 32"
              fill="none"
              stroke="rgba(159, 179, 217, 0.08)"
              strokeWidth="1"
            />
          </pattern>
          <radialGradient id="wf-glow" cx="50%" cy="50%" r="55%">
            <stop offset="0%" stopColor="#1E3A7A" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#0A1633" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="wf-coral-line" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#FF6340" stopOpacity="0.2" />
            <stop offset="50%" stopColor="#FF6340" stopOpacity="1" />
            <stop offset="100%" stopColor="#FFA088" stopOpacity="0.8" />
          </linearGradient>
        </defs>

        {/* Background technical grid + radial glow */}
        <rect width="640" height="420" fill="#0A1633" />
        <rect width="640" height="420" fill="url(#wf-grid)" />
        <ellipse cx="320" cy="210" rx="280" ry="170" fill="url(#wf-glow)" />

        {/* Corner framing ticks */}
        <path d="M24 40V24H40" stroke="#3B66B8" strokeWidth="1.5" />
        <path d="M600 24H616V40" stroke="#3B66B8" strokeWidth="1.5" />
        <path d="M24 380V396H40" stroke="#3B66B8" strokeWidth="1.5" />
        <path d="M600 396H616V380" stroke="#3B66B8" strokeWidth="1.5" />

        {step === 0 && (
          <g>
            {/* Step 01: Door / Ashgabat Hub Consolidation */}
            <text
              x="44"
              y="52"
              fill="#9FB3D9"
              fontFamily="JetBrains Mono, monospace"
              fontSize="11"
              letterSpacing="1.6"
            >
              STAGE 01 · ASHGABAT CONSOLIDATION HUB
            </text>
            <text
              x="466"
              y="52"
              fill="#FF6340"
              fontFamily="JetBrains Mono, monospace"
              fontSize="11"
              letterSpacing="1"
            >
              37.96°N 58.33°E
            </text>

            {/* Warehouse structure */}
            <path
              d="M72 280V152L170 116L268 152V280H72Z"
              fill="#112452"
              stroke="#3B66B8"
              strokeWidth="1.5"
            />
            <path
              d="M72 152H268"
              stroke="#2A4C94"
              strokeWidth="1.2"
              strokeDasharray="4 4"
            />
            {/* Loading dock doors */}
            <rect
              x="96"
              y="206"
              width="48"
              height="74"
              fill="#0A1633"
              stroke="#4A78CC"
              strokeWidth="1.2"
            />
            <rect
              x="160"
              y="206"
              width="84"
              height="74"
              fill="#0A1633"
              stroke="#FF6340"
              strokeWidth="1.5"
            />
            {/* Stacked cargo pallets inside dock */}
            <rect x="172" y="246" width="26" height="24" rx="2" fill="#1E3A7A" stroke="#6BA3FF" />
            <rect x="204" y="246" width="28" height="24" rx="2" fill="#FF6340" fillOpacity="0.85" />
            <rect x="184" y="220" width="32" height="22" rx="2" fill="#26498F" stroke="#9FB3D9" />

            {/* Conveyor / Flow path to truck */}
            <path
              d="M244 244H336"
              stroke="url(#wf-coral-line)"
              strokeWidth="2.5"
              strokeDasharray="6 4"
            />
            <polygon points="342,244 332,238 332,250" fill="#FF6340" />

            {/* Freight Truck (13.6m Tilt) */}
            <rect
              x="354"
              y="188"
              width="148"
              height="74"
              rx="4"
              fill="#172E64"
              stroke="#6BA3FF"
              strokeWidth="1.5"
            />
            <rect x="354" y="226" width="148" height="8" fill="#FF6340" />
            <text
              x="372"
              y="216"
              fill="#F8FAFC"
              fontFamily="Manrope, sans-serif"
              fontWeight="800"
              fontSize="13"
              letterSpacing="1.4"
            >
              HAZAR LINE
            </text>
            {/* Cab */}
            <path
              d="M506 208H542L558 232V262H506V208Z"
              fill="#1E3A7A"
              stroke="#6BA3FF"
              strokeWidth="1.5"
            />
            <path d="M518 216H538L549 232H518V216Z" fill="#0A1633" />
            <rect x="554" y="246" width="5" height="8" rx="1" fill="#FF6340" />
            {/* Wheels */}
            <circle cx="384" cy="272" r="12" fill="#0A1633" stroke="#9FB3D9" strokeWidth="2.5" />
            <circle cx="416" cy="272" r="12" fill="#0A1633" stroke="#9FB3D9" strokeWidth="2.5" />
            <circle cx="476" cy="272" r="12" fill="#0A1633" stroke="#9FB3D9" strokeWidth="2.5" />
            <circle cx="534" cy="272" r="12" fill="#0A1633" stroke="#9FB3D9" strokeWidth="2.5" />

            {/* Ground line */}
            <line x1="56" y1="286" x2="584" y2="286" stroke="#3B66B8" strokeWidth="1.5" />

            {/* Telemetry badges */}
            <rect x="72" y="314" width="152" height="52" rx="8" fill="#112452" stroke="rgba(159,179,217,0.22)" />
            <text x="88" y="335" fill="#9FB3D9" fontFamily="JetBrains Mono, monospace" fontSize="10">WEIGHT CHECK</text>
            <text x="88" y="354" fill="#F8FAFC" fontFamily="JetBrains Mono, monospace" fontSize="13" fontWeight="600">VERIFIED · ISO</text>

            <rect x="244" y="314" width="152" height="52" rx="8" fill="#112452" stroke="rgba(159,179,217,0.22)" />
            <text x="260" y="335" fill="#9FB3D9" fontFamily="JetBrains Mono, monospace" fontSize="10">GPS SEAL</text>
            <text x="260" y="354" fill="#FF6340" fontFamily="JetBrains Mono, monospace" fontSize="13" fontWeight="600">ACTIVE · 24/7</text>

            <rect x="416" y="314" width="152" height="52" rx="8" fill="#112452" stroke="rgba(159,179,217,0.22)" />
            <text x="432" y="335" fill="#9FB3D9" fontFamily="JetBrains Mono, monospace" fontSize="10">DOCS PACKAGE</text>
            <text x="432" y="354" fill="#F8FAFC" fontFamily="JetBrains Mono, monospace" fontSize="13" fontWeight="600">CMR / TIR READY</text>
          </g>
        )}

        {step === 1 && (
          <g>
            {/* Step 02: Port / Turkmenbashy Terminal */}
            <text
              x="44"
              y="52"
              fill="#9FB3D9"
              fontFamily="JetBrains Mono, monospace"
              fontSize="11"
              letterSpacing="1.6"
            >
              STAGE 02 · TURKMENBASHY PORT TERMINAL B-04
            </text>
            <text
              x="466"
              y="52"
              fill="#FF6340"
              fontFamily="JetBrains Mono, monospace"
              fontSize="11"
              letterSpacing="1"
            >
              40.02°N 52.95°E
            </text>

            {/* STS Gantry Crane */}
            <path
              d="M150 286L180 112H238L268 286"
              stroke="#6BA3FF"
              strokeWidth="2.2"
              fill="none"
            />
            <line x1="162" y1="210" x2="256" y2="210" stroke="#3B66B8" strokeWidth="1.5" />
            <line x1="170" y1="158" x2="248" y2="158" stroke="#3B66B8" strokeWidth="1.5" />
            {/* Crane boom */}
            <path
              d="M96 126H496L478 112H112L96 126Z"
              fill="#172E64"
              stroke="#6BA3FF"
              strokeWidth="1.5"
            />
            {/* Crane tie cables */}
            <line x1="209" y1="84" x2="466" y2="112" stroke="#9FB3D9" strokeWidth="1.2" />
            <line x1="209" y1="84" x2="112" y2="112" stroke="#9FB3D9" strokeWidth="1.2" />
            <rect x="196" y="80" width="26" height="32" fill="#1E3A7A" stroke="#FF6340" strokeWidth="1.5" />

            {/* Spreader + Lifted 40ft ISO Container */}
            <rect x="356" y="126" width="28" height="12" fill="#FF6340" />
            <line x1="364" y1="138" x2="342" y2="184" stroke="#9FB3D9" strokeWidth="1.5" />
            <line x1="376" y1="138" x2="398" y2="184" stroke="#9FB3D9" strokeWidth="1.5" />
            <rect
              x="316"
              y="184"
              width="108"
              height="40"
              rx="2"
              fill="#FF6340"
              stroke="#F8FAFC"
              strokeWidth="1.5"
            />
            <text
              x="332"
              y="209"
              fill="#0A1633"
              fontFamily="JetBrains Mono, monospace"
              fontSize="11"
              fontWeight="700"
            >
              HLTU 408219
            </text>

            {/* Stacked yard containers */}
            <rect x="76" y="250" width="70" height="36" fill="#172E64" stroke="#4A78CC" />
            <rect x="76" y="212" width="70" height="36" fill="#1E3A7A" stroke="#6BA3FF" />

            {/* Quay wall + vessel berth */}
            <rect x="56" y="286" width="248" height="22" fill="#172E64" stroke="#3B66B8" />
            {/* Vessel hull right side */}
            <path
              d="M320 264H544L566 296H330L320 264Z"
              fill="#112452"
              stroke="#6BA3FF"
              strokeWidth="1.5"
            />
            <line x1="326" y1="286" x2="558" y2="286" stroke="#FF6340" strokeWidth="3" />
            <rect x="436" y="236" width="84" height="28" fill="#1E3A7A" stroke="#4A78CC" />

            {/* Water waves */}
            <path
              d="M304 304 Q 344 296, 384 304 T 464 304 T 544 304 T 594 304"
              stroke="#3B66B8"
              strokeWidth="1.8"
              fill="none"
            />

            {/* Bottom metrics */}
            <rect x="72" y="330" width="156" height="44" rx="8" fill="#112452" stroke="rgba(159,179,217,0.22)" />
            <text x="88" y="357" fill="#F8FAFC" fontFamily="JetBrains Mono, monospace" fontSize="11">BERTH B-04 · STS CRANE</text>

            <rect x="244" y="330" width="156" height="44" rx="8" fill="#112452" stroke="rgba(159,179,217,0.22)" />
            <text x="260" y="357" fill="#FF6340" fontFamily="JetBrains Mono, monospace" fontSize="11">CUSTOMS · CLEARED</text>

            <rect x="416" y="330" width="156" height="44" rx="8" fill="#112452" stroke="rgba(159,179,217,0.22)" />
            <text x="432" y="357" fill="#F8FAFC" fontFamily="JetBrains Mono, monospace" fontSize="11">20FT / 40FT / RO-RO</text>
          </g>
        )}

        {step === 2 && (
          <g>
            {/* Step 03: Sea / Corridor Transit */}
            <text
              x="44"
              y="52"
              fill="#9FB3D9"
              fontFamily="JetBrains Mono, monospace"
              fontSize="11"
              letterSpacing="1.6"
            >
              STAGE 03 · CASPIAN FEEDER &amp; MIDDLE CORRIDOR
            </text>
            <text
              x="466"
              y="52"
              fill="#FF6340"
              fontFamily="JetBrains Mono, monospace"
              fontSize="11"
              letterSpacing="1"
            >
              THROUGH B/L · TITR
            </text>

            {/* Concentric radar arcs */}
            <circle cx="320" cy="215" r="140" stroke="rgba(107,163,255,0.14)" strokeDasharray="4 6" />
            <circle cx="320" cy="215" r="92" stroke="rgba(107,163,255,0.18)" strokeDasharray="3 5" />

            {/* Multi-leg corridor arcs */}
            <path
              d="M 104 236 Q 190 128, 286 204"
              stroke="#FF6340"
              strokeWidth="3"
              fill="none"
            />
            <path
              d="M 286 204 Q 372 146, 444 190"
              stroke="#6BA3FF"
              strokeWidth="2.5"
              strokeDasharray="6 5"
              fill="none"
            />
            <path
              d="M 444 190 Q 496 156, 548 168"
              stroke="#FF6340"
              strokeWidth="3"
              fill="none"
            />

            {/* Stylized vessel silhouette along Caspian leg */}
            <g transform="translate(174, 152) rotate(-10)">
              <path d="M0 14H46L54 22H4L0 14Z" fill="#F8FAFC" />
              <rect x="10" y="6" width="12" height="8" fill="#FF6340" />
              <rect x="24" y="6" width="12" height="8" fill="#3B66B8" />
              <rect x="38" y="3" width="6" height="11" fill="#E8EEF7" />
            </g>

            {/* Hub nodes */}
            {[
              { x: 104, y: 236, code: 'TKB', label: 'TÜRKMENBAŞY', primary: true },
              { x: 286, y: 204, code: 'BAK', label: 'BAKU (ALAT)', primary: false },
              { x: 444, y: 190, code: 'PTI', label: 'POTI', primary: false },
              { x: 548, y: 168, code: 'IST', label: 'ISTANBUL / EU', primary: true },
            ].map((node) => (
              <g key={node.code}>
                <circle
                  cx={node.x}
                  cy={node.y}
                  r={node.primary ? 13 : 10}
                  fill={node.primary ? 'rgba(255,99,64,0.22)' : 'rgba(107,163,255,0.2)'}
                />
                <circle
                  cx={node.x}
                  cy={node.y}
                  r={node.primary ? 6 : 5}
                  fill={node.primary ? '#FF6340' : '#F8FAFC'}
                  stroke="#0A1633"
                  strokeWidth="2"
                />
                <text
                  x={node.x}
                  y={node.y + 28}
                  textAnchor="middle"
                  fill="#F8FAFC"
                  fontFamily="JetBrains Mono, monospace"
                  fontSize="11"
                  fontWeight="700"
                >
                  {node.code}
                </text>
                <text
                  x={node.x}
                  y={node.y + 42}
                  textAnchor="middle"
                  fill="#9FB3D9"
                  fontFamily="JetBrains Mono, monospace"
                  fontSize="9"
                >
                  {node.label}
                </text>
              </g>
            ))}

            {/* Legend bar */}
            <rect x="72" y="318" width="496" height="52" rx="10" fill="#112452" stroke="rgba(159,179,217,0.22)" />
            <line x1="96" y1="344" x2="128" y2="344" stroke="#FF6340" strokeWidth="3" />
            <text x="138" y="348" fill="#F8FAFC" fontFamily="JetBrains Mono, monospace" fontSize="11">SEA FEEDER LEG</text>
            <line x1="276" y1="344" x2="308" y2="344" stroke="#6BA3FF" strokeWidth="2.5" strokeDasharray="5 4" />
            <text x="318" y="348" fill="#F8FAFC" fontFamily="JetBrains Mono, monospace" fontSize="11">RAIL / ROAD TRANSIT</text>
            <text x="482" y="348" fill="#FF6340" fontFamily="JetBrains Mono, monospace" fontSize="11" fontWeight="700">SLA 98.4%</text>
          </g>
        )}

        {step === 3 && (
          <g>
            {/* Step 04: Door / Destination Delivery */}
            <text
              x="44"
              y="52"
              fill="#9FB3D9"
              fontFamily="JetBrains Mono, monospace"
              fontSize="11"
              letterSpacing="1.6"
            >
              STAGE 04 · FINAL MILE &amp; POD HANDOVER
            </text>
            <text
              x="484"
              y="52"
              fill="#FF6340"
              fontFamily="JetBrains Mono, monospace"
              fontSize="11"
              letterSpacing="1"
            >
              POD SIGNED
            </text>

            {/* Arrival Route Line */}
            <path
              d="M72 246H268"
              stroke="url(#wf-coral-line)"
              strokeWidth="2.5"
              strokeDasharray="6 4"
            />

            {/* Delivery truck arriving */}
            <rect x="96" y="196" width="112" height="52" rx="4" fill="#172E64" stroke="#6BA3FF" strokeWidth="1.5" />
            <rect x="96" y="224" width="112" height="6" fill="#FF6340" />
            <path d="M212 208H238L250 226V248H212V208Z" fill="#1E3A7A" stroke="#6BA3FF" strokeWidth="1.5" />
            <circle cx="122" cy="256" r="10" fill="#0A1633" stroke="#9FB3D9" strokeWidth="2.2" />
            <circle cx="184" cy="256" r="10" fill="#0A1633" stroke="#9FB3D9" strokeWidth="2.2" />
            <circle cx="232" cy="256" r="10" fill="#0A1633" stroke="#9FB3D9" strokeWidth="2.2" />

            {/* Receiver Facility */}
            <rect
              x="292"
              y="148"
              width="256"
              height="122"
              rx="8"
              fill="#112452"
              stroke="#3B66B8"
              strokeWidth="1.5"
            />
            <rect x="316" y="182" width="84" height="88" fill="#0A1633" stroke="#4A78CC" />
            {/* Verified POD Shield/Check */}
            <circle cx="472" cy="208" r="36" fill="rgba(255,99,64,0.16)" stroke="#FF6340" strokeWidth="2" />
            <path
              d="M456 208L467 219L490 194"
              stroke="#FF6340"
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Ground line */}
            <line x1="56" y1="270" x2="584" y2="270" stroke="#3B66B8" strokeWidth="1.5" />

            {/* Summary cards */}
            <rect x="72" y="304" width="236" height="58" rx="8" fill="#112452" stroke="rgba(159,179,217,0.22)" />
            <text x="90" y="327" fill="#9FB3D9" fontFamily="JetBrains Mono, monospace" fontSize="10">IMPORT CLEARANCE</text>
            <text x="90" y="347" fill="#F8FAFC" fontFamily="JetBrains Mono, monospace" fontSize="12" fontWeight="600">RELEASED · ZERO DEMURRAGE</text>

            <rect x="332" y="304" width="236" height="58" rx="8" fill="#112452" stroke="rgba(255,99,64,0.35)" />
            <text x="350" y="327" fill="#9FB3D9" fontFamily="JetBrains Mono, monospace" fontSize="10">DELIVERY STATUS</text>
            <text x="350" y="347" fill="#FF6340" fontFamily="JetBrains Mono, monospace" fontSize="12" fontWeight="600">CONFIRMED · e-POD ISSUED</text>
          </g>
        )}
      </svg>
    </div>
  );
}
