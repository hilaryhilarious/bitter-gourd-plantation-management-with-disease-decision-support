import "../assets/flaticon.css";
const glyphs = {
  "menu-burger": "\uec09",
  "home": "\ue9d2",
  "users": "\uf404",
  "document": "\ue654",
  "book-alt": "\ue21e",
  "user": "\uf3a9",
  "sign-out-alt": "\uf08b",
  "leaf": "\ueb14",
  "chart-histogram": "\ue3b5",
  "calendar": "\ue30c",
  "box": "\ue25f",
  "cross": "\ue576",
  "arrow-small-right": "\ue0f1",
  "refresh": "\uef4b",
  "download": "\ue67e",
  "picture": "\uee34",
  "shield-check": "\uf04f",
  "check-circle": "\ue3d8",
  "cloud-upload-alt": "\ue4b4",
  "add-image": "\ue032",
  "seedling": "\uf025",
  "marker": "\uebce",
  "search": "\uf015",
  "eye": "\ue725",
  "eye-crossed": "\ue728",
  "exclamation": "\ue717",
  "spinner": "\uf146",
  "plus": "\uee7f",
  "trash": "\uf31c",
  "arrow-left": "\ue0e6",
  "arrow-right": "\ue0ec"
};
export function Icon({name,size=20,className="",style,...props}) {
  return <span aria-hidden="true" className={`flaticon-icon ${className}`} style={{fontSize:size,width:size,height:size,...style}} {...props}>{glyphs[name] || glyphs.document}</span>;
}
const make = name => function Flaticon(props) { return <Icon name={name} {...props}/>; };
export const Menu = make("menu-burger");
export const X = make("cross");
export const LogOut = make("sign-out-alt");
export const Eye = make("eye");
export const EyeOff = make("eye-crossed");
export const Plus = make("plus");
export const Trash2 = make("trash");
export const Users = make("users");
export const BookOpen = make("book-alt");
export const Leaf = make("leaf");
export const CheckCircle2 = make("check-circle");
export const ImagePlus = make("add-image");
export const ShieldCheck = make("shield-check");
export const UploadCloud = make("cloud-upload-alt");
export const ArrowRight = make("arrow-right");
export const ArrowLeft = make("arrow-left");
export const CalendarDays = make("calendar");
export const MapPin = make("marker");
export const Search = make("search");
export const Sprout = make("seedling");
export const AlertCircle = make("exclamation");
export const LoaderCircle = make("spinner");
