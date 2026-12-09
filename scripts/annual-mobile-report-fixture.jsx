import React from "react";
import {createRoot} from "react-dom/client";
import AnnualMobileReport from "../src/annual-mobile-report.jsx";
import {annualExampleSections} from "../src/annual-theater-preview.jsx";
const source=annualExampleSections("a");
const partial=new URLSearchParams(location.search).has("partial");
const sections=partial?source.filter(x=>["summary","month4","month7","spring","wealth","closing"].includes(x.key)):source;
window.fixtureBody=source.find(x=>x.key==="month4").body;
createRoot(document.getElementById("root")).render(<main><AnnualMobileReport result={{annualYear:2027,partial,report:{sections}}}/></main>);
