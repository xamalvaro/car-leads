import type { ReactNode } from "react";
import type { Words } from "@/words/words";
import { CarShape } from "./CarDrawing";
import styles from "./RoadTrip.module.css";

type Signs = Words["onTheCar"];

/** The curb. Every place is 300 wide and stands on it. */
export const CURB = 250;

const color = (name: string) => `var(--color-${name})`;
const WALL = color("place-wall");
const RED = color("car-family");
const RED_DARK = color("car-family-dark");
const BLUE = color("car-work");
const BLUE_DARK = color("car-work-dark");
const YELLOW = color("curb");
const WHITE = color("panel");
const METAL = color("car-hubcap");
const INK = color("text");

type Placed = { x: number; size?: number };

function Palm({ x, size = 1 }: Placed) {
  return (
    <g transform={`translate(${x} ${CURB}) scale(${size})`} className={styles.palm}>
      <path d="M0 0Q4-46 1-92" />
      <path d="M1-92q-14-14-30 2M1-92q-17-3-24 15M1-92q14-14 30 2M1-92q17-3 24 15M1-92q-6-14-20-16M1-92q6-14 20-16" />
    </g>
  );
}

function Tree({ x, size = 1 }: Placed) {
  return (
    <g transform={`translate(${x} ${CURB}) scale(${size})`}>
      <path d="M-3 0v-46h6V0z" fill={color("place-wood")} />
      <g fill={color("scene-palms")}>
        <circle cy="-62" r="26" />
        <circle cx="16" cy="-48" r="16" />
      </g>
    </g>
  );
}

/** Lit from inside at night. */
function Window({ x, y, width = 14, height = 16 }: { x: number; y: number; width?: number; height?: number }) {
  const pane = { x, y, width, height };
  return (
    <>
      <rect {...pane} fill={color("car-glass")} />
      <rect {...pane} fill={color("scene-bulb")} className={styles.night} />
    </>
  );
}

function Sign({ x, y, size, fill = WHITE, children }: { x: number; y: number; size: number; fill?: string; children: string }) {
  return (
    <text x={x} y={y} fontSize={size} fill={fill} className={styles.sign}>
      {children}
    </text>
  );
}

function House({ x, size, wall, roof }: Placed & { wall: string; roof: string }) {
  return (
    <g transform={`translate(${x} ${CURB}) scale(${size})`}>
      <path d="M0 0v-62h112V0z" fill={wall} />
      <path d="M-10-60L56-104l66 44z" fill={roof} />
      <path d="M46 0v-38h22V0z" fill={roof} />
      <Window x={14} y={-46} width={22} height={20} />
      <Window x={78} y={-46} width={22} height={20} />
    </g>
  );
}

function Home() {
  return (
    <>
      <Tree x={-6} />
      <House x={8} size={1.45} wall={WALL} roof={RED_DARK} />
      <Tree x={180} size={1.35} />
      <House x={190} size={1.25} wall={color("tag-reached")} roof={BLUE_DARK} />
      <Tree x={350} size={1.4} />
    </>
  );
}

function Beach() {
  return (
    <>
      <path d="M-50 250v-52h400v52z" fill={color("place-sea")} />
      <path d="M-10 212h36m40 10h30m46-12h40m44 12h34" className={styles.waves} />
      <path d="M212 196v-52l30 46h-26v6zM206 196h46l-9 11h-30z" fill={WHITE} />
      <path d="M-76 250q6-54 50-58 34 40 176 36t176-36q44 4 50 58z" fill={color("place-sand")} />
      {/* The lifeguard's tower */}
      <path d="M44 232l8-54M100 232l-8-54M46 214h52" stroke={color("place-wood")} strokeWidth="4" />
      <path d="M42 146h60v36H42z" fill={WHITE} />
      <path d="M34 148l38-20 38 20z" fill={RED} />
      <Window x={52} y={154} width={40} height={16} />
      <path d="M72 128v-20" stroke={INK} strokeWidth="2" />
      <path d="M72 108h20l-5 6 5 6H72z" fill={YELLOW} />
      {/* A beach umbrella */}
      <path d="M176 236l8-60" stroke={METAL} strokeWidth="3" />
      <path d="M146 176a40 34 0 0 1 78 10z" fill={RED} />
      <path d="M168 179q6-24 22-30 6 14 12 34z" fill={WHITE} />
      <Palm x={8} size={1.2} />
      <Palm x={286} size={1.3} />
    </>
  );
}

function Diner({ words }: { words: Signs }) {
  return (
    <>
      <Palm x={8} size={1.05} />
      <path d="M24 250v-78q0-14 14-14h224q14 0 14 14v78z" fill={WHITE} />
      <path d="M24 176h252v10H24zM24 232h252v18H24z" fill={RED} />
      <path d="M44 158v-10h212v10z" fill={METAL} />
      <Window x={36} y={192} width={42} height={32} />
      <Window x={84} y={192} width={42} height={32} />
      <Window x={174} y={192} width={42} height={32} />
      <Window x={222} y={192} width={42} height={32} />
      <path d="M134 250v-60h32v60z" fill={BLUE_DARK} />
      {/* The sign on the roof, with a cup */}
      <path d="M84 150v-12M216 150v-12" stroke={INK} strokeWidth="4" />
      <rect x="56" y="100" width="188" height="40" rx="8" fill={BLUE_DARK} />
      <Sign x={168} y={128} size={22}>
        {words.signs.coffee}
      </Sign>
      <path d="M74 110h26v12q0 10-10 10h-6q-10 0-10-10z" fill={WHITE} />
      <path d="M100 113h5q5 0 5 5t-5 5h-5" fill="none" stroke={WHITE} strokeWidth="3" />
      <Palm x={300} size={0.95} />
    </>
  );
}

function Park() {
  return (
    <>
      <path d="M-60 250q20-22 80-22h260q60 0 80 22z" fill={color("scene-palms")} />
      <Tree x={18} size={1.7} />
      <Tree x={282} size={1.5} />
      <Tree x={336} size={1.2} />
      {/* The bandstand */}
      <path d="M84 234v-14h132v14z" fill={METAL} />
      <path d="M92 220v-68h7v68zM128 220v-68h7v68zM165 220v-68h7v68zM201 220v-68h7v68z" fill={WHITE} />
      <path d="M96 204h108" stroke={WHITE} strokeWidth="4" />
      <path d="M76 156q50-10 74-44 24 34 74 44z" fill={RED_DARK} />
      <path d="M150 114V96" stroke={INK} strokeWidth="2" />
      <path d="M150 96h18l-5 5 5 5h-18z" fill={YELLOW} />
    </>
  );
}

function PostOffice({ words }: { words: Signs }) {
  return (
    <>
      <Tree x={4} size={1.2} />
      <path d="M34 250V140h206v110z" fill={WALL} />
      <path d="M26 142h222v-14H26z" fill={BLUE_DARK} />
      <rect x="54" y="150" width="166" height="28" rx="3" fill={BLUE_DARK} />
      <Sign x={137} y={171} size={20}>
        {words.signs.mail}
      </Sign>
      <Window x={48} y={192} width={50} height={32} />
      <Window x={176} y={192} width={50} height={32} />
      <path d="M118 250v-60h38v60z" fill={RED_DARK} />
      {/* An envelope over the door */}
      <rect x="116" y="96" width="42" height="28" rx="3" fill={WHITE} stroke={INK} strokeWidth="2" />
      <path d="M117 98l20 15 20-15" fill="none" stroke={INK} strokeWidth="2" />
      <path d="M268 250V92" stroke={METAL} strokeWidth="4" />
      <path d="M268 94h34l-7 11 7 11h-34z" fill={RED} />
    </>
  );
}

function GasStation({ words }: { words: Signs }) {
  return (
    <>
      <path d="M150 250v-66h140v66z" fill={WALL} />
      <Window x={164} y={200} width={48} height={30} />
      <path d="M228 250v-46h26v46z" fill={BLUE_DARK} />
      <path d="M34 250V146h8v104zM196 250V146h8v104z" fill={METAL} />
      <path d="M6 112h232v36H6z" fill={RED} />
      <path d="M6 140h232v8H6z" fill={YELLOW} />
      <Sign x={122} y={134} size={19}>
        {words.signs.gas}
      </Sign>
      <path d="M20 149h204l24 100H-6z" fill={color("scene-bulb-glow")} opacity=".22" className={styles.night} />
      <path d="M262 184v-62h6v62z" fill={METAL} />
      <rect x="242" y="86" width="46" height="44" rx="4" fill={WHITE} stroke={INK} strokeWidth="2" />
      <path d="M265 93q13 16 13 23a13 9 0 0 1-26 0q0-7 13-23z" fill={RED} />
    </>
  );
}

function Bank({ words }: { words: Signs }) {
  const floors = [0, 1, 2, 3];
  return (
    <>
      <path d="M-6 250V122h62v128z" fill={color("place-tower")} />
      <path d="M246 250V104h64v146z" fill={color("place-tower-far")} />
      {floors.slice(1).map((floor) => (
        <g key={floor} transform={`translate(0 ${floor * 28})`}>
          <Window x={6} y={106} />
          <Window x={30} y={106} />
        </g>
      ))}
      {floors.map((floor) => (
        <g key={floor} transform={`translate(0 ${floor * 28})`}>
          <Window x={256} y={116} />
          <Window x={282} y={116} />
        </g>
      ))}
      <path d="M66 250V150h168v100z" fill={WHITE} />
      <path d="M54 150l96-52 96 52z" fill={WHITE} stroke={color("line")} strokeWidth="3" />
      <Sign x={150} y={142} size={19} fill={INK}>
        {words.bank}
      </Sign>
      <path d="M78 156h16v94H78zM112 156h16v94h-16zM172 156h16v94h-16zM206 156h16v94h-16z" fill={METAL} />
      <path d="M138 250v-76h24v76z" fill={BLUE_DARK} />
    </>
  );
}

const FLAGS = [155, 162, 165, 163, 158, 154, 159, 163, 164, 161];
const FLAG_COLORS = [RED, YELLOW, BLUE, color("car-errands")];

function CarLot() {
  return (
    <>
      <path d="M14 250V146h6v104zM280 250V146h6v104z" fill={METAL} />
      <path d="M17 150q66 34 133 4 66 30 133-4" fill="none" stroke={INK} strokeWidth="1.4" />
      {FLAGS.map((y, index) => (
        <path
          key={index}
          transform={`translate(${30 + index * 24} ${y})`}
          d="M0 0h16l-8 17z"
          fill={FLAG_COLORS[index % FLAG_COLORS.length]}
        />
      ))}
      <Palm x={0} size={1.2} />
      <Palm x={302} size={1.05} />
      <g transform="translate(196 210) scale(.36)">
        <CarShape use="work" />
      </g>
      <g transform="translate(-4 210) scale(.36)">
        <CarShape use="errands" />
      </g>
      {/* The sales office */}
      <path d="M100 250v-52h100v52z" fill={WALL} />
      <path d="M90 200l12-22h96l12 22z" fill={RED_DARK} />
      <Window x={110} y={208} width={36} height={24} />
      <path d="M160 250v-42h26v42z" fill={BLUE_DARK} />
    </>
  );
}

/** In the order the car drives past them. */
export const PLACES = {
  home: Home,
  bank: Bank,
  gasStation: GasStation,
  beach: Beach,
  diner: Diner,
  park: Park,
  postOffice: PostOffice,
  carLot: CarLot,
} satisfies Record<string, (props: { words: Signs }) => ReactNode>;

export type Place = keyof typeof PLACES;
