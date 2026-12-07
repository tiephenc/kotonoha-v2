// KOTONOHA 2 · archives du quartier : de vieux papiers oubliés dans les décors de la maison et du quartier, qu'on note dans un
// carnet. Le texte est rangé encodé (base64) pour ne pas se lire en parcourant le code : le découvrir fait partie du jeu.
// État dans le journal (préférences `maison.archive.*`, entiers) ; dessins dans les pièces (`traces`, sous l'éclairage, et
// `voile`, par-dessus) ; sons de synthèse (Web Audio, jamais sans geste). Aucun flash rapide : un seul fondu lent au plus.
import { lirePref, reglerPref } from '../../../../app/etude.js';
import { R } from './decor.js';

const BLOB = 'eyJpbnRybyI6IkRlcyBub3RlcyBkZSB2b3RyZSBtYWluLCBhdSBjcmF5b24uIFZvdXMgbmUgdm91cyBzb3V2ZW5leiBwYXMgZGUgbGVzIGF2b2lyIHRvdXRlcyDDqWNyaXRlcy4iLCJib3VjbGUiOiJMZSBzb2lyIGRlcyBsYW50ZXJuZXMsIGVuY29yZS4g44G+44Gf44CB44GC44Gu5aSPe+OBquOBpH3jga7lpJx744KI44KLfeOAgiIsImJvdWNsZU4iOiJWb3VzIGzigJlhdmV6IGTDqWrDoCB2w6ljdSB7eH0gZm9pcy4gTGVzIG5vdGVzLCBlbGxlcywgc29udCByZXN0w6llcy4iLCJzaWduYWwiOiJRdWVscXVlIGNob3NlIGEgY2hhbmfDqSBkYW5zIHZvdHJlIGNhcm5ldC4iLCJiYWRnZSI6IkJhZGdlIHNlY3JldCA6IOacgOW+jHvjgZXjgYTjgZR944Gu5LiAe+OBsuOBqH3jgrPjg54sIMKrIGxlIGRlcm5pZXIgcGxhbiDCuy4iLCJpbmRpY2VzIjpbeyJ0aXRyZSI6IlVuIHRpY2tldCBzb3VzIGxlIGRpc3RyaWJ1dGV1ciIsImNvdXJ0IjoiU291cyBsZSBkaXN0cmlidXRldXIsIGNvaW5jw6kgZGFucyBsYSBwb3Vzc2nDqHJlIDogdW4gdmlldXggdGlja2V0IGRlIGNpbsOpbWEuIFZvdXMgbGUgbm90ZXogZGFucyB2b3RyZSBjYXJuZXQuIiwibG9uZyI6IkNvaW5jw6kgc291cyBsZSBkaXN0cmlidXRldXIsIGzDoCBvw7kgZG9ydCBsZSBjaGF0IDogdW4gdGlja2V0IGRlIGNpbsOpbWEgamF1bmkuIMKrIOaciOW9seW6p3vjgaTjgY3jgYvjgZLjgZZ9IMK3IOacgOe1guWbnnvjgZXjgYTjgZfjgoXjgYbjgYvjgYR9IDIz5pmCe+OBmH0gwrcgRjEzIMK3IOaYreWSjHvjgZfjgofjgYbjgo99NjLlubR744Gt44KTfTjmnIh744GM44GkfTE25pele+OBq+OBoX0gwrsuIExhIGRlcm5pw6hyZSBzw6lhbmNlIGR1IDE2IGFvw7t0IDE5ODcsIGxlIHNvaXIgZHUg54Gv57Gg5rWBe+OBqOOBhuOCjeOBhuOBquOBjH3jgZcsIHF1YW5kIG9uIGNvbmZpZSBkZXMgbGFudGVybmVzIMOgIGxhIG1lci4gTGUgY2hhdCBvdXZyZSB1biDFk2lsIGV0IHZvdXMgcmVnYXJkZSBsZSByYW1hc3Nlci4gSWwgbmUgbGUgcmVmZXJtZSBxdeKAmXVuZSBmb2lzIGxlIHRpY2tldCBkYW5zIHZvdHJlIHBvY2hlLiJ9LHsidGl0cmUiOiJVbiBhdmlzIHN1ciBsZSBwb3RlYXUiLCJjb3VydCI6IlN1ciBsZSBwb3RlYXUsIHNvdXMgZGVzIGNvdWNoZXMgZOKAmWFmZmljaGVzLCB1biB2aWVpbCBhdmlzIGRlIHJlY2hlcmNoZS4gVm91cyBsZSByZWNvcGlleiBkYW5zIHZvdHJlIGNhcm5ldC4iLCJsb25nIjoiU291cyBkZXMgY291Y2hlcyBk4oCZYWZmaWNoZXMgYXJyYWNow6llcywgdW4gYXZpcyBkZSByZWNoZXJjaGUgZMOpbGF2w6kgOiDCqyDlsIt744Gf44GafeOBreS6unvjgbPjgah9LiDFjHRhIFNoaW7igJlpY2hpLCA0MSBhbnMsIHDDqmNoZXVyLiBEaXNwYXJ1IGxlIHNvaXIgZHUg54Gv57Gg5rWB44GXLCBsZSAxNiBhb8O7dCAxOTc5LCBwcsOocyBkdSBwaGFyZSBkdSBjYXAuIFbDqnR1IGTigJl1biDmtbTooaN744KG44GL44GffSBncmlzLiDCuyBFbiBiYXMsIMOgIGxhIG1haW4gOiDCqyBTYXlvIGF0dGVuZCB0b24gcmV0b3VyLiDCuyBRdWVscXXigJl1biBhIGdyYXR0w6kgbGUgbW90IMKrIGF0dGVuZCDCuyBqdXNxdeKAmcOgIHRyb3VlciBsZSBwYXBpZXIuIn0seyJ0aXRyZSI6IkxlIGZhdXRldWlsIEYxMyIsImNvdXJ0IjoiU3VyIGzigJlhY2NvdWRvaXIgZOKAmXVuIGZhdXRldWlsIGR1IHJhbmcgRiwgZGVzIGxldHRyZXMgZ3JhdsOpZXMuIFZvdXMgbGVzIG5vdGV6LiIsImxvbmciOiJSYW5nIEYsIGZhdXRldWlsIDEzLiBEYW5zIGxlIGJvaXMgZGUgbOKAmWFjY291ZG9pciwgZ3JhdsOpIMOgIGxhIHBvaW50ZSBk4oCZdW5lIMOpcGluZ2xlLCB0csOocyBmaW4gOiDCqyBlbGxlIG7igJlhIHBhcyByZWdhcmTDqSBsYSBmaW4gwrsuIFNvdXMgbGUgc2nDqGdlLCBkYW5zIGxhIHBvdXNzacOocmUsIHVuIHDDqXRhbGUgc8OpY2jDqSwgYmxhbmMsIGVuIGZvcm1lIGRlIHRyb21wZXR0ZSA6IHVuZSBmbGV1ciBkZSDlpJzpoZR744KI44KL44GM44GKfSwgbOKAmWlwb23DqWUgYmxhbmNoZSBxdeKAmW9uIGFwcGVsbGUgwqsgZmxldXIgZGUgbHVuZSDCuywgcXVpIG5lIHPigJlvdXZyZSBxdeKAmcOgIGxhIG51aXQgdG9tYsOpZS4ifSx7InRpdHJlIjoiTGUgY2FoaWVyIGRlIGxhIGNhYmluZSIsIm51aXQiOnRydWUsImpvdXIiOiJMYSBsdWNhcm5lIGRlIGxhIGNhYmluZSBkZSBwcm9qZWN0aW9uIGVzdCBmZXJtw6llLiIsImNvdXJ0IjoiUGFyIGxhIGx1Y2FybmUgZGUgbGEgY2FiaW5lLCB1bmUgbHVtacOocmUgYm91Z2UsIGFsb3JzIHF1ZSBsYSBzYWxsZSBlc3QgdmlkZS4gU3VyIGxlIHJlYm9yZCwgdW4gdmlldXggY2FoaWVyLiBWb3VzIGxlIHJlY29waWV6LiIsImxvbmciOiJMZSBjYWhpZXIgZGUgYm9yZCBkZSBsYSBjYWJpbmUsIMOgIGxhIGNvdXZlcnR1cmUgcm91c3NpZSwgZGUgbGEgbWFpbiBkZSBLdXJva2kgVMWNcnUsIHByb2plY3Rpb25uaXN0ZS4gRGVybmnDqHJlIHBhZ2UsIDE2IGFvw7t0IDE5ODcgOlxuwqsgMjEgaCAwMCA6IHRoZXJtb3MgZGUg6bqm6Iy2e+OCgOOBjuOBoeOCg30gcmVtcGxpLCBjb21tZSBjaGFxdWUgc29pci5cbjIyIGggNTUgOiBlbnRyYWN0ZS4gVW5lIGNpZ2FyZXR0ZSBkZWhvcnMuXG4yMyBoIDAwIDogZGVybmnDqHJlIHPDqWFuY2UsIHNhbGxlIHByZXNxdWUgdmlkZS4gRjEzIG9jY3Vww6kuXG5K4oCZYWkgY29sbMOpIGxhIGNvcGllIMOgIGxhIGZpbiBkdSBwZXRpdCBmaWxtIGRlIGzigJllbnRyYWN0ZSwgY2VsdWkgZHUgcGhhcmUgZXQgZGUgbGEgYmFycXVlLiBT4oCZaWwgbeKAmWFycml2ZSBxdWVscXVlIGNob3NlLCBxdeKAmW9uIGxlIHBhc3NlIGp1c3F14oCZYXUgYm91dC4gSHVpdCBhbnMgcXVlIGplIG1lIHRhaXMuIMK7XG5MYSBzdWl0ZSBlc3QgaWxsaXNpYmxlIDogbGEgcGFnZSBhIGJyw7tsw6kgcGFyIGxlIGJhcy4ifSx7InRpdHJlIjoiTGUgcmVnaXN0cmUgZGVzIHByw6p0cyIsImNvdXJ0IjoiVG91dCBlbiBoYXV0IGRlIGzigJnDqWNoZWxsZSwgdW4gcmVnaXN0cmUgZGVzIHByw6p0cyBvdWJsacOpIHN1ciBsZSBkZXJuaWVyIHJheW9uLiBWb3VzIGVuIHJlY29waWV6IHVuZSBsaWduZS4iLCJsb25nIjoiTGUgcmVnaXN0cmUgZGVzIHByw6p0cyBkZSBs4oCZw6l0w6kgMTk4Ny4gVW5lIGxpZ25lIGF1IGNyYXlvbiA6IMKrIDIgYW/Du3QuIOOAjuaXpeacrHvjgavjgbvjgpN944Gu5pyJ5q+S5qSN54mpe+OChuOBhuOBqeOBj+OBl+OCh+OBj+OBtuOBpH3jgI8gKFBsYW50ZXMgdG94aXF1ZXMgZHUgSmFwb24pLiBFbXBydW50w6kgcGFyIDog5aSq55Swe+OBiuOBiuOBn33lsI/lpJx744GV44KIfSAocGVyc29ubmVsKS4gUmVuZHUgOiDigKYgwrsgTGEgY2FzZSBkdSByZXRvdXIgZXN0IHZpZGUuIExlIOWwjyBkZSDlsI/lpJwgYSB1bmUgZm9ybWUgY3VyaWV1c2UgOiBsZSB0cmFpdCBkdSBtaWxpZXUgZmluaXQgZW4gYm91Y2xlLCBjb21tZSB1biBuxZN1ZC4gRGFucyBsYSBtYXJnZSwgdW5lIHBhZ2UgY29ybsOpZSA6IOODiOODquOCq+ODluODiCwgbOKAmWFjb25pdCwgwqsgcXVpIHBvdXNzZSBkYW5zIGxlcyBtb250YWduZXMgZGUgSGFrb25lIMK7LiBMZSBjcmF5b24gYSBzb3VsaWduw6kgZGV1eCBmb2lzIGxlIG1vdCDCqyByYWNpbmUgwrsuIn0seyJ0aXRyZSI6IkxhIGZpY2hlIGR1IHBlcnNvbm5lbCIsImNvdXJ0IjoiRGFucyBsZSB2aWV1eCBmaWNoaWVyIGRlcyBsZWN0ZXVycywgdW5lIGZpY2hlIGR1IHBlcnNvbm5lbC4gVm91cyBsYSByZWNvcGllei4iLCJsb25nIjoiTGUgZmljaGllciBkZSBib2lzIGdyaW5jZS4gVW5lIGZpY2hlIGRlIDE5NzUgOiDCqyDFjHRhIFNheW8sIGJpYmxpb3Row6ljYWlyZS4gwrsgw4AgbGEgbGlnbmUgZGUgbOKAmWFkcmVzc2UsIHZvdXMgbGlzZXogZGV1eCBmb2lzIDogY+KAmWVzdCBsYSB2w7R0cmUuIExhIG1haXNvbiBhdSBzaMWNamksIGxhIHBvcnRlIGTigJllbnRyw6llLCBsZSBqYXJkaW4gw6AgbGEgbGFudGVybmUgZGUgcGllcnJlLiBFbGxlIGEgdsOpY3UgY2hleiB2b3VzIGRlIDE5NzUgw6AgbOKAmcOpdMOpIDE5ODguIEF1IGRvcywgYXUgY3JheW9uIDogwqsgUGFydGllLiBTYW5zIGFkcmVzc2UuIMK7In0seyJ0aXRyZSI6IkxlIGNhcnRlbCBkZSBsYSBncnVlIiwiY291cnQiOiJTb3VzIGxhIGdydWUgc3VyIGZvbmQgZOKAmW9yLCBsZSBjYXJ0ZWwgZGl0IDogwqsgZG9uIGFub255bWUsIDE5ODggwrsuIFZvdXMgbGUgbm90ZXouIiwibG9uZyI6IsKrIEdydWUgc3VyIGZvbmQgZOKAmW9yLiBFbmNyZSBldCBmZXVpbGxlIGTigJlvciBzdXIgcGFwaWVyLCBwYXJhdmVudCDDoCBkZXV4IGZldWlsbGVzLiBBdXRldXIgaW5jb25udS4gRG9uIGFub255bWUsIGF1dG9tbmUgMTk4OC4gwrsgTGUgY29uc2VydmF0ZXVyIGRlIGzigJnDqXBvcXVlLCBNLiBIYW5lZGEsIGEgYWpvdXTDqSBhdSBkb3MgZHUgY2FydGVsIDogwqsgTGl2csOpIGRlIG51aXQsIHNhbnMgbGV0dHJlLiBMYSBtYW5pw6hyZSByYXBwZWxsZSBsZXMgZMOpY29ycyBwZWludHMgZHUg5pyI5b2x5bqnLiDCuyBMZSBtdXPDqWUgbuKAmWEgamFtYWlzIGNoZXJjaMOpIHBsdXMgbG9pbi4ifSx7InRpdHJlIjoiU291cyBsYSBmZXVpbGxlIGTigJlvciIsIm51aXQiOnRydWUsImpvdXIiOiJMZSBwYXJhdmVudCBicmlsbGUgc291cyBsZXMgbGFtcGVzIGR1IG11c8OpZS4iLCJjb3VydCI6IkRhbnMgbGEgcMOpbm9tYnJlLCB1biBjb2luIGRlIGxhIGZldWlsbGUgZOKAmW9yIHPigJllc3Qgc291bGV2w6kuIElsIHkgYSBkZSBs4oCZZW5jcmUgZGVzc291cy4gVm91cyBsYSByZWNvcGllei4iLCJsb25nIjoiU291cyBsYSBmZXVpbGxlIGTigJlvciBkw6ljb2xsw6llLCBkZSBs4oCZZW5jcmUsIGTigJl1bmUgw6ljcml0dXJlIHNlcnLDqWUgcXVlIGxhIGRvcnVyZSBjYWNoYWl0IDogwqsg5YWr5pyI5Y2B5YWt5pele+OBr+OBoeOBjOOBpOOBmOOCheOBhuOCjeOBj+OBq+OBoX3jgIDnga/lj7B744Go44GG44Gg44GEfeOAgOimi3vjgb9944Gm44GE44GfIMK7LiBMZSAxNiBhb8O7dCwgbGUgcGhhcmUsIGplIHJlZ2FyZGFpcy4gRXQgdW5lIHNpZ25hdHVyZSBk4oCZdW4gc2V1bCBjYXJhY3TDqHJlIDog6buSe+OBj+OCjX0uIExlIHRhYmxlYXUgbuKAmcOpdGFpdCBwYXMgdW4gY2FkZWF1LiBD4oCZw6l0YWl0IHVuZSBsZXR0cmUuIn0seyJ0aXRyZSI6IkxlcyBvYmpldHMgdHJvdXbDqXMiLCJjb3VydCI6IkF1IHBhbm5lYXUgZGVzIG9iamV0cyB0cm91dsOpcywgZGV1eCBmaWNoZXMgdHLDqHMgYW5jaWVubmVzIG7igJlvbnQgamFtYWlzIMOpdMOpIGTDqWNyb2Now6llcy4gVm91cyBsZXMgcmVjb3BpZXouIiwibG9uZyI6IkRldXggZmljaGVzIGR1IDE3IGFvw7t0IDE5ODcsIHB1bmFpc8OpZXMgbOKAmXVuZSBzdXIgbOKAmWF1dHJlLlxuwqsgVHJvdXbDqSBkYW5zIGxhIGNhYmluZSBkZSBwcm9qZWN0aW9uIGR1IOaciOW9seW6pyA6IHVuIOewqnvjgYvjgpPjgZbjgZd9ICjDqXBpbmdsZSDDoCBjaGV2ZXV4KSBvcm7DqSBk4oCZdW5lIGZsZXVyIGRlIGx1bmUgZW4gw6ltYWlsIGJsYW5jLiBOb24gcsOpY2xhbcOpLiDCu1xuRXQsIGRlIGxhIG1haW4gZHUgY2hlZiBkZSBnYXJlLCBNLiBJc2hpZGEgOiDCqyBSZWdpc3RyZSBkdSAxNiBhb8O7dCA6IE0uIEhhbmVkYSBLxY16xY0sIGFsbGVyIGRlIDIxIGggMTIgcG91ciBLYW1ha3VyYSwgYmlsbGV0IHBvaW7Dp29ubsOpLiBSZXRvdXIgbGUgMTcgcGFyIGxlIHByZW1pZXIgdHJhaW4uIERpc3B1dGUgYXZlYyBNLiBLdXJva2kgw6AgMjAgaCwgc3VyIGxlIHF1YWkgOiDigJxUdSBhdXJhcyB0b24gYXJnZW50IG1hcmRpLuKAnSDCuyJ9LHsidGl0cmUiOiJVbiB2aWV1eCBmbHllciIsImNvdXJ0IjoiRGVycmnDqHJlIHVuZSBlbmNlaW50ZSwgdW4gZmx5ZXIgZGUgMTk4NywgZ3JpZmZvbm7DqSBhdSBkb3MuIFZvdXMgbGUgcmVjb3BpZXouIiwibG9uZyI6IsKrIENsdWIg5pyIe+OBpOOBjX0uIE51aXQgZGVzIGxhbnRlcm5lcy4gMTYgYW/Du3QgMTk4NywganVzcXXigJnDoCBs4oCZYXViZS4gwrsgQXUgZG9zLCBs4oCZw6ljcml0dXJlIHJvbmRlIGRlIE1vcmksIGxhIERKLCBjb21tZSB1biBwZW5zZS1iw6p0ZSBxdeKAmW9uIG5lIG1vbnRyZSDDoCBwZXJzb25uZSA6IMKrIFNheW8gZGFuc2UgZGVwdWlzIDIxIGggMzAuIDIyIGggNDAgOiBzb3J0aWUgcGFyIGxhIHBvcnRlIGRlIGRlcnJpw6hyZSwg4oCccHJlbmRyZSBs4oCZYWly4oCdLiBSZXZlbnVlIHZlcnMgbWludWl0LiBMZXMgbWFpbnMgZ2xhY8OpZXMuIFNlcyBjaGV2ZXV4IHNlbnRhaWVudCBsYSBmdW3DqWUsIGV0IGF1dHJlIGNob3NlIDogbGUgY2FtcGhyZSwgY29tbWUgbGVzIHLDqXNlcnZlcyBkZSBsYSBiaWJsaW90aMOocXVlLiBFbGxlIG3igJlhIGRpdCA6IOKAnErigJnDqXRhaXMgbMOgIHRvdXRlIGxhIG51aXQsIGTigJlhY2NvcmQgP+KAnSBK4oCZYWkgZGl0IGTigJlhY2NvcmQuIMK7In0seyJ0aXRyZSI6IlNvdXMgbGEgbGF0dGUiLCJudWl0Ijp0cnVlLCJqb3VyIjoiVW5lIGxhdHRlIGR1IHBsYW5jaGVyIGdyaW5jZSBzb3VzIGxlIHBpZWQuIiwiY291cnQiOiJMYSBsYXR0ZSBncmluY2UsIGV0IHNlIHNvdWzDqHZlLiBEZXNzb3VzLCB1bmUgZW52ZWxvcHBlIGphbWFpcyBwb3N0w6llLiBWb3VzIGxhIHJlY29waWV6LCBsZXMgbWFpbnMgdW4gcGV1IGZyb2lkZXMuIiwibG9uZyI6IlVuZSBlbnZlbG9wcGUgYWRyZXNzw6llIMOgIMKrIFNoaW7igJlpY2hpIMK7LCBzYW5zIHRpbWJyZSwgc2FucyBhZHJlc3NlLCBkZSBs4oCZw6l0w6kgMTk4OCwgc2lnbsOpZSBk4oCZdW4gc2V1bCBjYXJhY3TDqHJlIDog5bCPLCBsZSB0cmFpdCBkdSBtaWxpZXUgYm91Y2zDqSBjb21tZSB1biBuxZN1ZC5cbsKrIFNoaW7igJlpY2hpLFxuQ2VsYSBmYWl0IG5ldWYgYW5zLiBDZSBzb2lyLWzDoCwgc3VyIGxhIGpldMOpZSwgdHUgYXMgbGV2w6kgbGEgbWFpbiBzdXIgbW9pLCBlbmNvcmUsIGV0IGrigJlhaSB0ZW5kdSBsZXMgYnJhcy4gSmUgbmUgc2FpcyB0b3Vqb3VycyBwYXMgc2kgamUgdm91bGFpcyB0ZSByZXBvdXNzZXIgb3UgdGUgcmV0ZW5pci4gTOKAmWVhdSDDqXRhaXQgbm9pcmUsIGxlcyBsYW50ZXJuZXMgcGFzc2FpZW50LiBKZSBu4oCZYWkgYXBwZWzDqSBwZXJzb25uZS5cblF1ZWxxdeKAmXVuIGF2YWl0IHRvdXQgdnUuIElsIGEgZ2FyZMOpIGxlIHNpbGVuY2UgaHVpdCBhbnMsIGV0IHB1aXMgaWwgYSBldSBiZXNvaW4gZOKAmWFyZ2VudC4gSuKAmWFpIGZhaXQgY2UgcXXigJlpbCBmYWxsYWl0IHBvdXIgcXXigJlpbCBzZSB0YWlzZS4gSmUgY3JveWFpcyBxdWUgY2Ugc2VyYWl0IGZpbmkuXG5NYWlzIGxlIHByb2plY3RldXIgc+KAmWFsbHVtZSBlbmNvcmUsIMOgIHZpbmd0LXRyb2lzIGhldXJlcy4gTGVzIGVuZmFudHMgZGlzZW50IHF14oCZb24geSB2b2l0IGxhIG1lciwgZXQgZGV1eCBvbWJyZXMuIEplIHBhcnMgZGVtYWluLiBKZSBsYWlzc2UgbGEgbWFpc29uIMOgIHF1ZWxxdeKAmXVuIHF1aSBuZSBzYXVyYSByaWVuLlxu5bCPIMK7In0seyJ0aXRyZSI6IkF1IHBpZWQgZGUgbGEgbGFudGVybmUiLCJudWl0Ijp0cnVlLCJsYW50ZXJuZSI6dHJ1ZSwiam91ciI6IkRlIGxhIG1vdXNzZSBhdSBwaWVkIGRlIGxhIGxhbnRlcm5lLiBMYSB0ZXJyZSBzZW1ibGUgYXZvaXIgw6l0w6kgcmV0b3VybsOpZSwgaWwgeSBhIGxvbmd0ZW1wcy4gSWwgZmFpdCB0cm9wIHNvbWJyZSwgb3UgdHJvcCBjbGFpciwgcG91ciBlbiB2b2lyIGRhdmFudGFnZS4iLCJjb3VydCI6IsOAIGxhIGx1ZXVyIGRlIGxhIGxhbnRlcm5lLCBsYSB0ZXJyZSByZXRvdXJuw6llIGxhaXNzZSB2b2lyIGxlIGNvaW4gZOKAmXVuZSBib8OudGUgZW4gZmVyLiBWb3VzIGVuIG5vdGV6IGxlIGNvbnRlbnUuIiwibG9uZyI6IlVuZSBib8OudGUgw6AgdGjDqSByb3VpbGzDqWUsIGVudGVycsOpZSDDoCB1bmUgbWFpbiBkZSBwcm9mb25kZXVyLiBEZWRhbnMgOiB1biDnsKogZW4gw6ltYWlsIGJsYW5jIMOgIGZsZXVyIGRlIGx1bmUsIGxlIGp1bWVhdSBkZSBjZWx1aSBkZXMgb2JqZXRzIHRyb3V2w6lzIDsgdW4gcGV0aXQgZmxhY29uIGJydW4sIHZpZGUsIGRvbnQgbOKAmcOpdGlxdWV0dGUgZGl0IHNldWxlbWVudCDCqyDmoLl744GtfSDCuywgcmFjaW5lIDsgZXQgdW4gYm91dCBk4oCZYW1vcmNlIGRlIGZpbG0gOCBtbSwgbm9pcmNpLCBvw7kgb24gbGl0IGVuY29yZSDDoCBs4oCZZW5jcmUgOiDCqyDnga/lj7B744Go44GG44Gg44GEfSDkuIDkuZ3kuIPkuZ0gwrsuIn0seyJ0aXRyZSI6IkRhbnMgbGEgZmlzc3VyZSIsImNvdXJ0IjoiRGFucyB1bmUgZmlzc3VyZSBkdSBtdXIsIHVuIHBhcGllciBwbGnDqSBlbiBxdWF0cmUuIFZvdXMgbGUgcmVjb3BpZXouIiwibG9uZyI6IlVuZSBwYWdlIGFycmFjaMOpZSBk4oCZdW4gam91cm5hbCBpbnRpbWUsIDE5OTQsIGTigJl1biBhbmNpZW4gbG9jYXRhaXJlIGRlIGxhIG1haXNvbiA6XG7CqyBUcm9pc2nDqG1lIMOpdMOpIGljaS4gQ2hhcXVlIDE2IGFvw7t0LCB2ZXJzIHZpbmd0LXRyb2lzIGhldXJlcywgcXVlbHF14oCZdW4gZnJhcHBlIHRyb2lzIGNvdXBzIHNvdXMgbGUgcGxhbmNoZXIgZHUgc2Fsb24uIEplIGRlc2NlbmRzIDogcGVyc29ubmUuIENlIHNvaXIsIHBhciBsYSBmZW7DqnRyZSBkdSBGdWppLCBq4oCZYWkgdnUgdW5lIGZlbW1lIGVuIOa1tOihoyBkYW5zIGxlIGphcmRpbiwgYWNjcm91cGllIHByw6hzIGRlIGxhIGxhbnRlcm5lIGRlIHBpZXJyZSwgcXVpIGNyZXVzYWl0IGF2ZWMgbGVzIG1haW5zLiBMZXMgY2lnYWxlcyBjaGFudGFpZW50LCDjgqvjg4rjgqvjg4rjgqvjg4osIGFsb3JzIHF14oCZaWwgZmFpc2FpdCBudWl0IG5vaXJlLiBRdWFuZCBq4oCZYWkgYWxsdW3DqSwgaWwgbuKAmXkgYXZhaXQgcXVlIGxhIG1vdXNzZS4gSmUgbmUgcmVub3V2ZWxsZXJhaSBwYXMgbGUgYmFpbC4gwrsifSx7InRpdHJlIjoiTGEgbGV0dHJlIHNvdXMgbGEgcG9ydGUiLCJldmVuZW1lbnQiOnRydWUsImxvbmciOiJHbGlzc8OpZSBzb3VzIHZvdHJlIHBvcnRlLCBzYW5zIHRpbWJyZSwgZOKAmXVuZSDDqWNyaXR1cmUgdHJlbWJsw6llIGRlIHBlcnNvbm5lIMOiZ8OpZSA6IMKrIExlcyBsYW50ZXJuZXMgZW1wb3J0ZW50IGNldXggcXVpIHJlZ2FyZGVudC4gTGFpc3NleiBsYSBtZXIgb8O5IGVsbGUgZXN0LiDCuyBQb3VyIHRvdXRlIHNpZ25hdHVyZSwgdW4gY2FyYWN0w6hyZSA6IOWwjywgbGUgdHJhaXQgZHUgbWlsaWV1IGJvdWNsw6kgY29tbWUgdW4gbsWTdWQuIExhIG3Dqm1lIG1haW4gcXVlIGxlIHJlZ2lzdHJlIGRlIGxhIGJpYmxpb3Row6hxdWUsIHByw6hzIGRlIHF1YXJhbnRlIGFucyBwbHVzIHRhcmQuIEVsbGUgZXN0IGVuY29yZSBlbiB2aWUuIEV0IGVsbGUgc2FpdCBxdWUgdm91cyBjaGVyY2hlei4ifSx7InRpdHJlIjoiTGUgY2FybmV0IGRlIGNvdXJzZXMgZHUgdGF4aSBu4bWSIDQiLCJldmVuZW1lbnQiOnRydWUsImxvbmciOiJMZSBjaGF1ZmZldXIsIE0uIFRzdWppLCBnYXJkZSBzZXMgY2FybmV0cyBkZSBjb3Vyc2VzIGRhbnMgbGEgYm/DrnRlIMOgIGdhbnRzIGRlcHVpcyAxOTgwLiBJbCBvdXZyZSBjZWx1aSBkZSAxOTg3IHNhbnMgcXVlIHZvdXMgbGUgZGVtYW5kaWV6LCBjb21tZSBz4oCZaWwgYXR0ZW5kYWl0IGNlIG1vbWVudCA6IMKrIDE2IGFvw7t0LiAyMiBoIDQ4IDogY2x1YiDmnIgg4oaSIOaciOW9seW6py4gVW5lIHBhc3NhZ8OocmUgZW4geXVrYXRhLCDDqXBpbmdsZSBibGFuY2hlIGRhbnMgbGVzIGNoZXZldXgsIG9kZXVyIGRlIGNhbXBocmUuIFBhcyB1biBtb3QuIDIzIGggNDEgOiDmnIjlvbHluqcg4oaSIGNsdWIg5pyILCBsYSBtw6ptZS4gRWxsZSB0ZW5haXQgc2VzIG1haW5zIGzigJl1bmUgZGFucyBs4oCZYXV0cmUgY29tbWUgc2kgZWxsZSBhdmFpdCBmcm9pZCwgZW4gcGxlaW4gbW9pcyBk4oCZYW/Du3QuIMK7IElsIHJlZmVybWUgbGUgY2FybmV0IDogwqsgUGVyc29ubmUgbmUgbeKAmWEgamFtYWlzIHJpZW4gZGVtYW5kw6kuIEV0IGrigJlhdmFpcyBwZXVyIGRlcyBsYW50ZXJuZXMuIMK7In1dLCJmcmFnbWVudHMiOlt7InNldWlsIjoxLCJ0aXRyZSI6IktvaGFydSwgbmV1ZiBhbnMgwrcgam91cm5hbCBkZSB2YWNhbmNlcywgMTYgYW/Du3QgMTk4NyIsInRleHRlIjoiQ2Ugc29pciwgY+KAmcOpdGFpdCDnga/nsaDmtYF744Go44GG44KN44GG44Gq44GMfeOBlyAhIE1hbWFuIG3igJlhIGxhaXNzw6llIHZlaWxsZXIuIErigJlhaSBwb3PDqSB1bmUgbGFudGVybmUgcm9zZSBzdXIgbOKAmWVhdSBwb3VyIGdyYW5kLXDDqHJlLiBBcHLDqHMsIGVuIHJlbnRyYW50LCBq4oCZYWkgdnUgbGEgZGFtZSBkZXMgbGl2cmVzIHBhc3NlciBkZXZhbnQgbGUgZGlzdHJpYnV0ZXVyLCBlbiB5dWthdGEgYmxhbmMsIHRvdXRlIHNldWxlLCBhbG9ycyBxdWUgdG91dCBsZSBtb25kZSDDqXRhaXQgZW5jb3JlIGF1IHBvcnQuIEVsbGUgbWFyY2hhaXQgdml0ZS4gRWxsZSBhIHNvdXJpIGF1IGNoYXQuIEVsbGUgYXZhaXQgdW5lIGZsZXVyIGJsYW5jaGUgZGFucyBsZXMgY2hldmV1eCwgamUgbOKAmWFpIGRlc3NpbsOpZSBkYW5zIGxhIG1hcmdlLiBEZW1haW4sIGplIGx1aSByZW5kcyBtb24gbGl2cmUgc3VyIGxlcyDDqXRvaWxlcy4ifSx7InNldWlsIjozLCJ0aXRyZSI6Ikt1cm9raSDCtyAxNiBhb8O7dCAxOTc5LCBzdXIgbGUgY2FwIiwidGV4dGUiOiJMYSBjYW3DqXJhIDggbW0gcm9ucm9ubmUuIEplIGZpbG1lIGxlcyBsYW50ZXJuZXMgcXVpIGTDqXJpdmVudCB2ZXJzIGxlIHBoYXJlIDogY+KAmWVzdCBsYSBwbHVzIGJlbGxlIGltYWdlIGRlIGzigJlhbm7DqWUsIGplIGxhIGdhcmRlcmFpIHBvdXIgbOKAmWVudHJhY3RlLiBTdXIgbGEgamV0w6llLCBkZXV4IHNpbGhvdWV0dGVzLiBVbiBob21tZSBxdWkgY3JpZSwgdW5lIGZlbW1lIHF1aSByZWN1bGUuIFVuIGNvdXAsIGplIGNyb2lzLiBQdWlzIGxlcyBicmFzIGRlIGxhIGZlbW1lLCBldCBs4oCZaG9tbWUgcXVpIG7igJllc3QgcGx1cyBsw6AuIEplIG7igJlhcnLDqnRlIHBhcyBkZSBmaWxtZXIuIEplIG5lIHNhaXMgcGFzIHBvdXJxdW9pIGplIG7igJlhcnLDqnRlIHBhcyBkZSBmaWxtZXIuIEVsbGUgcmVzdGUgbG9uZ3RlbXBzIMOgIGdlbm91eC4gSmUgbmUgdm9pcyBwYXMgc29uIHZpc2FnZSA6IHVuIHl1a2F0YSBjbGFpciwgdW5lIGZsZXVyIGJsYW5jaGUgZGFucyBsZXMgY2hldmV1eC4gSmUgcmVudHJlLiBKZSByYW5nZSBsYSBib2JpbmUgZGFucyB1bmUgYm/DrnRlIGVuIGZlci4gSmUgbmUgZGlzIHJpZW4uIn0seyJzZXVpbCI6NSwidGl0cmUiOiJIYW5lZGEgwrcgbGEgZGV0dGUiLCJ0ZXh0ZSI6IkRldXggbWlsbGlvbnMgZGUgeWVucy4gS3Vyb2tpIG3igJlhdmFpdCBqdXLDqSBkZSByZW1ib3Vyc2VyIMOgIGxhIGZpbiBkZSBs4oCZw6l0w6kuIExlIDE2LCBzdXIgbGUgcXVhaSwgaWwgYXZhaXQgbOKAmWFpciBwcmVzcXVlIHNvdWxhZ8OpIDogwqsgVHUgbOKAmWF1cmFzIG1hcmRpLiBRdWVscXXigJl1biBtZSBkb2l0IGJpZW4gw6dhLiDCuyBKZSBzdWlzIHBhcnRpIGNoZXogbWEgbcOocmUsIMOgIEthbWFrdXJhLiBMZSAxNywgb24gbeKAmWEgYXBwcmlzIHNhIG1vcnQgYXUgdMOpbMOpcGhvbmUuIFVuIGFuIHBsdXMgdGFyZCwgdW4gcGFyYXZlbnQgZXN0IGFycml2w6kgYXUgbXVzw6llLCB1bmUgbnVpdCwgc2FucyBsZXR0cmUuIErigJlhaSByZWNvbm51IHNhIG1haW4gdG91dCBkZSBzdWl0ZS4gSWwgbeKAmWF2YWl0IGRpdCBxdeKAmWlsIHBlaWduYWl0IHVuZSBncnVlIMKrIHBvdXIgcXVlbHF14oCZdW4gwrsuIEplIG7igJlhaSBqYW1haXMgdm91bHUgc2F2b2lyIHBvdXIgcXVpLiJ9LHsic2V1aWwiOjcsInRpdHJlIjoiTW9yaSDCtyBjbHViIOaciCwgMTYgYW/Du3QgMTk4NyIsInRleHRlIjoiU2F5bywgY+KAmWVzdCBtb24gYW1pZSBk4oCZw6ljb2xlLiBEZXB1aXMgcXVlIFNoaW7igJlpY2hpIGF2YWl0IGRpc3BhcnUsIGVsbGUgbmUgc29ydGFpdCBwbHVzLiBDZSBzb2lyLWzDoCwgZWxsZSBlc3QgdmVudWUgZGFuc2VyLCBlbiB5dWthdGEsIGV0IGVsbGUgcmlhaXQgdHJvcCBmb3J0LiBRdWFuZCBsZXMgcG9saWNpZXJzIG3igJlvbnQgZGVtYW5kw6ksIGrigJlhaSBkaXQgcXXigJllbGxlIG7igJlhdmFpdCBwYXMgcXVpdHTDqSBsYSBwaXN0ZS4gSmUgbOKAmWFpIGNydSBlbiBsZSBkaXNhbnQuIEplIGxlIGNyb2lzIGVuY29yZSwgbGEgcGx1cGFydCBkZXMgbnVpdHMuIn0seyJzZXVpbCI6OSwidGl0cmUiOiJUc3VqaSDCtyB0YXhpIG7htZIgNCIsInRleHRlIjoiSmUgbuKAmWFpbWUgcGFzIGxlIHNvaXIgZGVzIGxhbnRlcm5lcy4gTW9uIHDDqHJlIGRpc2FpdCBxdWUgbGEgbWVyIHJlbmQgdG91am91cnMgY2UgcXXigJlvbiBsdWkgY29uZmllLiBDZXR0ZSBudWl0LWzDoCwgdW5lIGNsaWVudGUgc2VudGFpdCBsZSBjYW1waHJlIGV0IGxhIGZ1bcOpZS4gSmUgbOKAmWFpIHJlZ2FyZMOpZSBkYW5zIGxlIHLDqXRyb3Zpc2V1ciwgdW5lIHNldWxlIGZvaXMuIEVsbGUgcmVnYXJkYWl0IHNlcyBtYWlucy4ifSx7InNldWlsIjoxMSwidGl0cmUiOiJJc2hpZGEgwrcgbGVzIG9iamV0cyB0cm91dsOpcyIsInRleHRlIjoiTGUg57Cqe+OBi+OCk+OBluOBl30gZXN0IHJlc3TDqSBkYW5zIGxhIHZpdHJpbmUgZGVzIG9iamV0cyB0cm91dsOpcyBwZW5kYW50IGRlcyBhbm7DqWVzLiBDaGFxdWUgMTYgYW/Du3QgYXUgc29pciwgaWwgbuKAmXkgZXN0IHBsdXMuIENoYXF1ZSAxNyBhdSBtYXRpbiwgaWwgZXN0IHJldmVudSwgbGEgZmxldXIgdG91cm7DqWUgdmVycyBsYSB2aXRyZS4gSmUgbuKAmWFpIGphbWFpcyB2dSBxdWkgbGUgcHJlbmQuIEplIG7igJlhaSBqYW1haXMgdm91bHUgdm9pci4ifSx7InNldWlsIjoxMywidGl0cmUiOiJTYXlvIMK3IDE2IGFvw7t0IDE5ODcsIDIzIGggMjAiLCJ0ZXh0ZSI6IklsIHPigJllc3QgZW5kb3JtaSBzdXIgc2EgY2hhaXNlLCBsZSB0aGVybW9zIHJlbnZlcnPDqS4gTGUgcHJvamVjdGV1ciB0b3VybmUuIFN1ciBs4oCZw6ljcmFuLCBsYSBiYXJxdWUgZXQgbGUgcGhhcmUgOiBsYSBzYWxsZSBuZSByZWdhcmRlIHBhcy4gSmUgY2hlcmNoZSBsYSBib2JpbmUuIEVsbGUgZXN0IGzDoCwgZGFucyBsYSBib8OudGUgZW4gZmVyIDogwqsg54Gv5Y+we+OBqOOBhuOBoOOBhH0g5LiA5Lmd5LiD5LmdIMK7LiBKZSBsYSBicsO7bGUgZGFucyBsZSBzZWF1LiBMYSBmdW3DqWUgbW9udGUgZGFucyBsZSBmYWlzY2VhdSBldCwgcGVuZGFudCB1biBpbnN0YW50LCBzdXIgbOKAmcOpY3JhbiwgaWwgeSBhIGRldXggb21icmVzIHN1ciBsYSBqZXTDqWUuIENlIG7igJllc3QgcGFzIHBvc3NpYmxlIDogbGEgYm9iaW5lIGJyw7tsZSBkYW5zIG1lcyBtYWlucy4gSmUgcmVkZXNjZW5kcy4gSmUgbeKAmWFzc2llZHMgZW4gRjEzLiBKZSBuZSByZWdhcmRlIHBhcyBsYSBmaW4uIn0seyJzZXVpbCI6ImZpbiIsInRpdHJlIjoiTGEgY29tcHRpbmUgZHUgcXVhcnRpZXIiLCJ0ZXh0ZSI6IueBr+exoHvjgajjgYbjgo3jgYZ944Gy44Go44Gk44CA5rW3e+OBhuOBv33jgbjjgobjgY9cbueBr+exoOOBteOBn+OBpOOAgOW4sHvjgYvjgYh944KJ44Gq44GEXG7ljYHkuIDmmYJ744GY44KF44GG44GE44Gh44GYfeOBruOAgOaYoOWGmeapn3vjgYjjgYTjgZfjgoPjgY1944GMXG7opot744G/feOBn+S6unvjgbLjgah944Gu44CA6aGUe+OBi+OBin3jgpLmmKB744GG44GkfeOBmVxuwqsgVW5lIGxhbnRlcm5lIHPigJllbiB2YSBlbiBtZXIsIGRldXggbGFudGVybmVzIG5lIHJldmllbm5lbnQgcGFzIDsgbGUgcHJvamVjdGV1ciBkZSBvbnplIGhldXJlcyBtb250cmUgbGUgdmlzYWdlIGRlIHF1aSBhIHJlZ2FyZMOpLiDCuyBMZXMgZW5mYW50cyBkdSBxdWFydGllciBsYSBjaGFudGVudCBlbiBzYXV0YW50IMOgIGxhIGNvcmRlLiBBdWN1biBuZSBzYWl0IHF1aSBsYSBsZXVyIGEgYXBwcmlzZS4ifV0sImV2ZW5lbWVudHMiOlt7InNldWlsIjozLCJ0aXRyZSI6IlZpbmd0LXRyb2lzIGhldXJlcyIsInRleHRlIjoiVm91cyByZW50cmV6IHRhcmQuIExhIHJ1ZSBlc3QgdmlkZSwgZXQgbGVzIGNpZ2FsZXMgY2hhbnRlbnQgYWxvcnMgcXXigJlpbCBmYWl0IG51aXQgOiDjgqvjg4rjgqvjg4rjgqvjg4ouIExhIG1hcnF1aXNlIGR1IGNpbsOpbWEgc+KAmWFsbHVtZSB0b3V0ZSBzZXVsZSwgYW1wb3VsZSBhcHLDqHMgYW1wb3VsZS4gTGEgcG9ydGUgbuKAmWVzdCBwYXMgZmVybcOpZS4gw4AgbOKAmWludMOpcmlldXIsIGxlIHByb2plY3RldXIgcm9ucm9ubmUuIiwiY2hvaXgiOlt7ImxpYmVsbGUiOiJFbnRyZXIgZXQgcmVnYXJkZXIgbGUgZmlsbSBqdXNxdeKAmWF1IGJvdXQiLCJwZXVyIjoxLCJzdWl0ZSI6IkxhIHNhbGxlIGVzdCB2aWRlLiBTdXIgbOKAmcOpY3JhbiwgbGUgcGV0aXQgZmlsbSBkZSBs4oCZZW50cmFjdGUgOiBsYSBtZXIsIGxhIGJhcnF1ZSwgbGUgcGhhcmUuIFB1aXMgbOKAmWltYWdlIHNhdXRlLiBVbmUgamV0w6llLCBsYSBudWl0LCBkZXMgbGFudGVybmVzLiBEZXV4IG9tYnJlcy4gTGUgZmlsbSBz4oCZYXJyw6p0ZSBuZXQgc3VyIHVuIGJsYW5jIGJyw7tsw6kuIFF1YW5kIHZvdXMgdm91cyByZXRvdXJuZXosIGxlIGZhdXRldWlsIEYxMyBlc3QgcmFiYXR0dSwgY29tbWUgc2kgcXVlbHF14oCZdW4gdmVuYWl0IGRlIHNlIGxldmVyLiJ9LHsibGliZWxsZSI6IlJlbnRyZXIgw6AgbGEgbWFpc29uIHNhbnMgc2UgcmV0b3VybmVyIiwic3VpdGUiOiJEZXJyacOocmUgdm91cywgbGVzIGFtcG91bGVzIHPigJnDqXRlaWduZW50IHVuZSDDoCB1bmUsIGF1IHJ5dGhtZSBkZSB2b3MgcGFzLiDDgCBsYSBtYWlzb24sIGxhIGxhdHRlIGR1IHNhbG9uIGdyaW5jZSB0b3V0ZSBzZXVsZSwgdHJvaXMgZm9pcy4ifV19LHsic2V1aWwiOjYsInRpdHJlIjoiU291cyBsYSBwb3J0ZSIsInRleHRlIjoiQXUgbWF0aW4sIHVuZSBlbnZlbG9wcGUgYSDDqXTDqSBnbGlzc8OpZSBzb3VzIGxhIHBvcnRlIGTigJllbnRyw6llLiBQYXMgZGUgdGltYnJlLiBVbmUgw6ljcml0dXJlIHRyZW1ibMOpZS4iLCJjaG9peCI6W3sibGliZWxsZSI6IkxhIGxpcmUgZXQgbGEgZ2FyZGVyIiwiaW5kaWNlIjoxMywic3VpdGUiOiJWb3VzIGxhIGxpc2V6IGRldXggZm9pcywgcHVpcyB2b3VzIGxhIHJhbmdleiBkYW5zIGxlIGNhcm5ldC4ifSx7ImxpYmVsbGUiOiJMYSBicsO7bGVyIHNhbnMgbGEgbGlyZSIsInBldXIiOjEsInN1aXRlIjoiTGUgcGFwaWVyIHNlIHRvcmQgZGFucyBsYSBmbGFtbWUuIFVuZSBvZGV1ciBkZSBjYW1waHJlIGVtcGxpdCBsZSBzYWxvbiwgZXQgZWxsZSBuZSBz4oCZZW4gdmEgcGx1cy4ifV19LHsic2V1aWwiOjksInRpdHJlIjoiTGUgY2x1YiIsInRleHRlIjoiVW4gbWVzc2FnZSBzdXIgdm90cmUgdMOpbMOpcGhvbmUsIGTigJl1biBudW3DqXJvIGluY29ubnUgOiDCqyBJY2kgTW9yaSwgZHUgY2x1YiDmnIguIE9uIG3igJlhIGRpdCBxdWUgdm91cyBwb3NpZXogZGVzIHF1ZXN0aW9ucyBzdXIgU2F5by4gVmVuZXogY2Ugc29pci4gT24gcGFybGVyYS4gwrsiLCJjaG9peCI6W3sibGliZWxsZSI6IlByZW5kcmUgbGUgdGF4aSBu4bWSIDQiLCJpbmRpY2UiOjE0LCJzdWl0ZSI6IkF1IGNsdWIsIE1vcmkgdm91cyBhdHRlbmQgYXUgYmFyIDogwqsgRWxsZSBu4oCZYSByaWVuIGZhaXQuIEVsbGUgw6l0YWl0IGzDoCB0b3V0ZSBsYSBudWl0LiDCuyBFbGxlIHLDqXDDqHRlIGxhIHBocmFzZSB0cm9pcyBmb2lzLCDDoCBs4oCZaWRlbnRpcXVlLCBzYW5zIGNsaWduZXIgZGVzIHlldXguIn0seyJsaWJlbGxlIjoiWSBhbGxlciDDoCBwaWVkLCBwYXIgbGEgcnVlIHNvbWJyZSIsInBldXIiOjEsInN1aXRlIjoiUXVlbHF14oCZdW4gbWFyY2hlIGRlcnJpw6hyZSB2b3VzLCBhdSBtw6ptZSBwYXMuIFF1YW5kIHZvdXMgdm91cyBhcnLDqnRleiwgbGVzIHBhcyBjb250aW51ZW50IGVuY29yZSB1biBwZXUuIEF1IGNsdWIsIE1vcmkgcsOpcMOodGUgOiDCqyBFbGxlIMOpdGFpdCBsw6AgdG91dGUgbGEgbnVpdC4gwrsgVm91cyBuZSB0cm91dmV6IHBhcyBkZSB0YXhpIHBvdXIgcmVudHJlci4ifSx7ImxpYmVsbGUiOiJOZSBwYXMgeSBhbGxlciIsInN1aXRlIjoiTGUgbWVzc2FnZSBz4oCZZWZmYWNlIHRvdXQgc2V1bC4gTGUgbGVuZGVtYWluLCBpbCBu4oCZZXN0IHBsdXMgZGFucyB2b3RyZSB0w6lsw6lwaG9uZS4ifV19XSwicXVlc3Rpb25zIjp7InF1aSI6WyJRdWkgPyIsW1siaGFuZWRhIiwiTS4gSGFuZWRhLCBsZSBjb25zZXJ2YXRldXIgZHUgbXVzw6llIl0sWyJ0c3VqaSIsIk0uIFRzdWppLCBsZSBjaGF1ZmZldXIgZHUgdGF4aSBu4bWSIDQiXSxbIm1vcmkiLCJNb3JpLCBsYSBESiBkdSBjbHViIOaciCJdLFsiaXNoaWRhIiwiTS4gSXNoaWRhLCBsZSBjaGVmIGRlIGdhcmUiXSxbInNheW8iLCJNbWUgxYx0YSBTYXlvLCBsYSBiaWJsaW90aMOpY2FpcmUiXSxbIm1hbGVkaWN0aW9uIiwiTGEgbWFsw6lkaWN0aW9uIGRlcyBsYW50ZXJuZXMiXV1dLCJjb21tZW50IjpbIkNvbW1lbnQgPyIsW1siZmV1IiwiTOKAmWluY2VuZGllIGRlIGxhIGNhYmluZSJdLFsiY2h1dGUiLCJVbmUgY2h1dGUgZGFucyBs4oCZZXNjYWxpZXIgZGUgbGEgY2FiaW5lIl0sWyJ0aGUiLCJMZSDpuqbojLZ744KA44GO44Gh44KDfSBkdSB0aGVybW9zLCDDoCBs4oCZYWNvbml0Il0sWyJjb2V1ciIsIlJpZW4gOiBzb24gY8WTdXIgYSBsw6JjaMOpIl1dXSwicG91cnF1b2kiOlsiUG91cnF1b2kgPyIsW1siZGV0dGUiLCJVbmUgZGV0dGUgZOKAmWFyZ2VudCJdLFsiYW1vdXIiLCJVbiBhbW91ciByZWZ1c8OpIl0sWyJmaWxtIiwiSWwgYXZhaXQgZmlsbcOpIGxhIGpldMOpZSwgZW4gMTk3OSJdLFsidGFibGVhdSIsIlVuIHRhYmxlYXUgdm9sw6kiXV1dLCJjb25maWRlbnQiOlsiw4AgcXVpIGNvbmZpZXIgbGUgY2FybmV0ID8iLFtbInRzdWppIiwiTS4gVHN1amkiXSxbIm1vcmkiLCJNb3JpIl0sWyJoYW5lZGEiLCJNLiBIYW5lZGEiXSxbImlzaGlkYSIsIkxhIHBvbGljZSwgcGFyIE0uIElzaGlkYSJdLFsicGVyc29ubmUiLCJQZXJzb25uZSJdXV19LCJub21zIjp7ImhhbmVkYSI6Ik0uIEhhbmVkYSIsInRzdWppIjoiTS4gVHN1amkiLCJtb3JpIjoiTW9yaSIsImlzaGlkYSI6Ik0uIElzaGlkYSJ9LCJzb2x1dGlvbiI6eyJxdWkiOiJzYXlvIiwiY29tbWVudCI6InRoZSIsInBvdXJxdW9pIjoiZmlsbSIsImNvbmZpZGVudCI6InRzdWppIn0sInJlY29tbWVuY2UiOiLigJQgTGUgc29pciBkZXMgbGFudGVybmVzIHJlY29tbWVuY2UuIiwibWFucXVlcyI6eyJjb21tZW50IjoiY29tbWVudCBpbCBlc3QgbW9ydCwgZXhhY3RlbWVudCIsInBvdXJxdW9pIjoicG91cnF1b2kiLCJsZXR0cmUiOiJ1bmUgcHJldXZlIHF14oCZZWxsZSBlc3QgZW5jb3JlIGzDoCwgYXVqb3VyZOKAmWh1aSIsInRheGkiOiJsZSB0cmFqZXQgZGUgY2V0dGUgbnVpdC1sw6AsIG1pbnV0ZSBwYXIgbWludXRlIiwiY29waWUiOiJjZSBxdWUgbW9udHJlIGxhIGZpbiBkdSBmaWxtIGRlIGzigJllbnRyYWN0ZSJ9LCJmaW5zIjpbeyJ0aXRyZSI6IkNldXggcXVpIHJlZ2FyZGVudCIsInRleHRlIjoiVm91cyDDqWNyaXZleiDCqyBsYSBtYWzDqWRpY3Rpb24gwrsgZXQgcmVmZXJtZXogbGUgY2FybmV0LiBDZSBzb2lyLWzDoCwgw6AgdmluZ3QtdHJvaXMgaGV1cmVzLCBsZSBwcm9qZWN0ZXVyIHPigJlhbGx1bWUuIFZvdXMgw6p0ZXMgZGFucyBsYSBzYWxsZSBzYW5zIHZvdXMgc291dmVuaXIgZOKAmXkgw6p0cmUgZW50csOpLiBTdXIgbOKAmcOpY3JhbiwgbGEgbWVyLCBsYSBiYXJxdWUsIGxlIHBoYXJlLiBQdWlzIHVuZSBjaGFtYnJlLCB1biBmdXRvbiwgdW5lIGZlbsOqdHJlIHN1ciBsZSBGdWppIDogbGEgdsO0dHJlLiBRdWVscXXigJl1biBkb3J0IGRhbnMgdm90cmUgZnV0b24uIFF1ZWxxdeKAmXVuIHNlIGzDqHZlLCBldCByZWdhcmRlIGxhIGNhbcOpcmEuIEPigJllc3Qgdm91cy4gTGVzIGNpZ2FsZXMgY2hhbnRlbnQuIn0seyJ0aXRyZSI6IkxhIG1hdXZhaXNlIGxhbnRlcm5lIiwidGV4dGUiOiJWb3VzIG1vbnRyZXogbGUgY2FybmV0LiBMZSBxdWFydGllciDDqWNvdXRlLCBwdWlzIGxlIHF1YXJ0aWVyIHBhcmxlLiBFbiB1bmUgc2VtYWluZSwge3h9IG5lIHNvcnQgcGx1cyA7IGVuIHVuIG1vaXMsIGxhIHBvcnRlIHJlc3RlIGNsb3NlIHBvdXIgZGUgYm9uLiBMZXMgZW5mYW50cyBjaGFudGVudCBsYSBjb21wdGluZSBzb3VzIHZvcyBmZW7DqnRyZXMuIExlIDE2IGFvw7t0IHN1aXZhbnQsIHVuZSBsYW50ZXJuZSBlc3QgcG9zw6llIHN1ciB2b3RyZSBzZXVpbCwgYWxsdW3DqWUsIGF2ZWMgdm90cmUgbm9tIMOpY3JpdCBkZXNzdXMsIGTigJl1bmUgw6ljcml0dXJlIGJvdWNsw6llLiJ9LHsidGl0cmUiOiJM4oCZYW1pZSIsInRleHRlIjoiTW9yaSBsaXQgbGUgY2FybmV0IGp1c3F14oCZYXUgYm91dCBzYW5zIHJpZW4gZGlyZS4gUHVpcyBlbGxlIHNvdXJpdCwgdHLDqHMgZG91Y2VtZW50IDogwqsgTWVyY2kgZGUgbWUgbOKAmWF2b2lyIG1vbnRyw6kgw6AgbW9pIGTigJlhYm9yZC4gwrsgTGEgbnVpdCBzdWl2YW50ZSwgbGUg5pyI5b2x5bqnIGJyw7tsZS4gT24gcmV0cm91dmUgbGEgYm9iaW5lIGRlIGzigJllbnRyYWN0ZSBmb25kdWUgZGFucyBsZSBwcm9qZWN0ZXVyLiBNb3JpIG5lIHNhaXQgcmllbiwgTW9yaSBu4oCZYSByaWVuIHZ1LCBNb3JpIGEgZGFuc8OpIHRvdXRlIGxhIG51aXQuIn0seyJ0aXRyZSI6IkxlIGNvbGxlY3Rpb25uZXVyIiwidGV4dGUiOiJNLiBIYW5lZGEgZmV1aWxsZXR0ZSBsZSBjYXJuZXQgZXQgc+KAmWFycsOqdGUgbG9uZ3RlbXBzIHN1ciBsYSBmZXVpbGxlIGTigJlvci4gwqsgVm91cyBhdmV6IGJpZW4gZmFpdCBkZSB2ZW5pciBtZSB2b2lyLiDCuyBMZSBwYXJhdmVudCBxdWl0dGUgbGUgbXVzw6llIGxhIHNlbWFpbmUgc3VpdmFudGUsIMKrIHBvdXIgcmVzdGF1cmF0aW9uIMK7LiBJbCBuZSByZXZpZW50IHBhcy4gTS4gSGFuZWRhIHBhcnQgZW4gdm95YWdlLCBxdWVscXVlIHBhcnQgdmVycyBIYWtvbmUuIExlIDE2IGFvw7t0LCBvbiBsZSByZXRyb3V2ZSBlbmRvcm1pIGRhbnMgc29uIGJ1cmVhdSwgdW5lIHRhc3NlIGRlIHRow6kgZnJvaWQgcHLDqHMgZGUgbGEgbWFpbi4ifSx7InRpdHJlIjoiQ2xhc3PDqSBzYW5zIHN1aXRlIiwidGV4dGUiOiJNLiBJc2hpZGEgYXBwZWxsZSBsZSBjb21taXNzYXJpYXQuIFVuIGluc3BlY3RldXIgcG9saSBwcmVuZCBkZXMgbm90ZXMsIGNvbXBhcmUgYXZlYyBsZSBkb3NzaWVyIGRlIDE5ODcgOiDCqyBhcnLDqnQgY2FyZGlhcXVlLCBpbmNlbmRpZSBhY2NpZGVudGVsIMK7LiDCqyBEZXMgcGFwaWVycywgdW5lIMOpcGluZ2xlLCB1bmUgY29tcHRpbmUgZOKAmWVuZmFudHPigKYgwrsgSWwgcmVmZXJtZSBsZSBkb3NzaWVyLiBFbiBwYXJ0YW50LCBpbCBkaXQsIHNhbnMgdm91cyByZWdhcmRlciA6IMKrIE9uIG5lIGTDqXRlcnJlIHBhcyBsZXMgbGFudGVybmVzLiDCuyJ9LHsidGl0cmUiOiJTZXVsIGRhbnMgbGEgY2FiaW5lIiwidGV4dGUiOiJWb3VzIGdhcmRleiBsZSBjYXJuZXQgcG91ciB2b3VzIDogdm91cyB2b3VsZXogw6p0cmUgc8O7ci4gTGUgMTYgYW/Du3QsIMOgIHZpbmd0LXRyb2lzIGhldXJlcywgdm91cyBtb250ZXogc2V1bCBkYW5zIGxhIGNhYmluZSBwb3VyIHBhc3NlciBsYSBmaW4gZHUgZmlsbS4gTGUgcHJvamVjdGV1ciBz4oCZYWxsdW1lIGF2YW50IHF1ZSB2b3VzIG5lIGxlIHRvdWNoaWV6LiBEZXJyacOocmUgdm91cywgdW5lIG9kZXVyIGRlIGNhbXBocmUsIGV0IHVuZSB2b2l4IHRyw6hzIGNhbG1lIDogwqsgVm91cyBkZXZleiBhdm9pciBzb2lmLiBK4oCZYWkgYXBwb3J0w6kgZHUgdGjDqS4gwrsifSx7InRpdHJlIjoiU2FucyBwcmV1dmUiLCJ0ZXh0ZSI6Ik0uIFRzdWppIHZvdXMgY3JvaXQuIElsIGzigJlhIHRvdWpvdXJzIHN1LCBkaXQtaWwuIE1haXMgaWwgbWFucXVlIHF1ZWxxdWUgY2hvc2UgOiB7eH0uIFNhbnMgY2VsYSwgY2UgbuKAmWVzdCBxdeKAmXVuZSBoaXN0b2lyZSBkZSBwbHVzIHN1ciBsZSBzb2lyIGRlcyBsYW50ZXJuZXMuIElsIHJhbmdlIHNvbiBjYXJuZXQgZGFucyBsYSBib8OudGUgw6AgZ2FudHMuIMKrIExhIHByb2NoYWluZSBmb2lzIMK7LCBkaXQtaWwsIGNvbW1lIHPigJlpbCBzYXZhaXQgcXXigJlpbCB5IGVuIGF1cmFpdCB1bmUuIn0seyJ0aXRyZSI6IkxlIGRlcm5pZXIgcGxhbiIsInRleHRlIjoiTS4gVHN1amkgbGl0IGxlIGNhcm5ldCwgaG9jaGUgbGEgdMOqdGUsIGV0IHZvdXMgY29uZHVpdCBhdSDmnIjlvbHluqcgc2FucyBtZXR0cmUgbGUgY29tcHRldXIuIElsIGNvbm5hw650IGxhIGNhYmluZSA6IGpldW5lLCBpbCB5IGxpdnJhaXQgbGVzIGJvYmluZXMuIFZvdXMgcGFzc2V6IGVuc2VtYmxlIGxlIHBldGl0IGZpbG0gZGUgbOKAmWVudHJhY3RlLCBqdXNxdeKAmWF1IGJvdXQuIExhIG1lciwgbGEgYmFycXVlLCBsZSBwaGFyZS4gUHVpcyAxOTc5IDogbGEgamV0w6llLCBsZXMgbGFudGVybmVzLCB1biBob21tZSBxdWkgZnJhcHBlLCB1bmUgZmVtbWUgcXVpIHJlY3VsZSwgZGVzIGJyYXMgdGVuZHVzLiBFdCBsYSBmZW1tZSBxdWkgcmVzdGUgw6AgZ2Vub3V4IGxvbmd0ZW1wcywgdHLDqHMgbG9uZ3RlbXBzLCBhdSBib3JkIGRlIGzigJllYXUgbm9pcmUuXG5MYSBjb3BpZSBwYXJ0IMOgIGxhIHBvbGljZSBhdmVjIGxlIGNhcm5ldCwgbGEgbGV0dHJlIGV0IGxlIGNhcm5ldCBkZSBjb3Vyc2VzLiBUcm9pcyBzZW1haW5lcyBwbHVzIHRhcmQgYXJyaXZlIHVuZSBjYXJ0ZSBwb3N0YWxlIGTigJl1bmUgbWFpc29uIGRlIHJldHJhaXRlIGRlIEhha29uZSwgZGUgbOKAmcOpY3JpdHVyZSBib3VjbMOpZSA6IMKrIE1lcmNpIGTigJlhdm9pciByZWdhcmTDqSBqdXNxdeKAmcOgIGxhIGZpbi4gTW9pLCBqZSBu4oCZYWkgamFtYWlzIHB1LiDlsI8gwrtcbkxlIHNvaXIgZGVzIGxhbnRlcm5lcyBzdWl2YW50LCBsZSBwcm9qZWN0ZXVyIG5lIHPigJlhbGx1bWUgcGFzLiBQb3VyIGxhIHByZW1pw6hyZSBmb2lzIGRlcHVpcyAxOTc5LCBsZXMgY2lnYWxlcyBzZSB0YWlzZW50IMOgIGxhIHRvbWLDqWUgZGUgbGEgbnVpdC4ifV0sInZyYWkiOnsidGl0cmUiOiJBcHLDqHMiLCJ0ZXh0ZSI6IkxlIOaciOW9seW6pyBhIHJlcHJpcyBzZXMgc8OpYW5jZXMuIMOAIGzigJllbnRyYWN0ZSwgb24gcGFzc2UgdG91am91cnMgbGUgcGV0aXQgZmlsbSBkZSBsYSBiYXJxdWUgZXQgZHUgcGhhcmUgOyBpbCBz4oCZYXJyw6p0ZSBtYWludGVuYW50IHN1ciBsZXMgbGFudGVybmVzLCBxdWkgZMOpcml2ZW50LCB0csOocyBsb2luLCB2ZXJzIGxhIG1lci4gTGUgY2hhdCBkdSBkaXN0cmlidXRldXIgZG9ydCBzdXIgbOKAmWF1dHJlIG9yZWlsbGUuIn0sImJpemFycmUiOnsiZGlzdHJpYnV0ZXVyIjoiR2F0YW7igKYgTGUgZGlzdHJpYnV0ZXVyIGZhaXQgdG9tYmVyIHVuIOm6puiMtnvjgoDjgY7jgaHjgoN9LiBJbCBlc3QgdGnDqGRlLCBhbG9ycyBxdWUgbGEgbWFjaGluZSBlc3QgcsOpZnJpZ8OpcsOpZS4iLCJrb2kiOiJMZXMgY2FycGVzIG5lIHZpZW5uZW50IHBhcy4gRWxsZXMgcmVzdGVudCBhdSBmb25kLCBpbW1vYmlsZXMsIHRvdXJuw6llcyB2ZXJzIGxhIGxhbnRlcm5lLiIsImZ1dG9uIjoiTGUgZnV0b24gZXN0IHRpw6hkZS4gVm91cyBu4oCZeSBhdmV6IHBhcyBkb3JtaSBkZXB1aXMgY2UgbWF0aW4uIiwicG9wY29ybiI6IkxhIGN1dmUgw6AgcG9wLWNvcm4gZXN0IGZyb2lkZS4gUXVlbHF14oCZdW4gYSBsYWlzc8OpIHVuIGdvYmVsZXQgZGUgdGjDqSBzdXIgbGUgY29tcHRvaXIuIn19';
let X = null;
/** Le contenu, décodé à la première lecture. */
export function contenu() {
  if (!X) X = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(BLOB), (c) => c.charCodeAt(0))));
  return X;
}

// ——— État ———
export const SUJETS = Object.freeze({ indices: 'maison.archive.i', boucle: 'maison.archive.b', choix: 'maison.archive.c', fins: 'maison.archive.e', resolu: 'maison.archive.f' });
/** Cachettes du décor : id de meuble (geometrie.js) → numéro d'indice. */
export const CACHETTES = Object.freeze({
  'pied-distributeur': 0, 'avis-poteau': 1, 'siege-f13': 2, 'cabine': 3, 'haut-echelle': 4, 'fichier': 5, 'cartel-grue': 6,
  'coin-or': 7, 'objets-trouves': 8, 'flyer': 9, 'latte': 10, 'pied-lanterne': 11, 'fissure': 12,
});
const DECOR = 13;               // indices 0 à 12 : le décor ; 13 et 14 : les choix de la nuit
const PROPRES_BOUCLE = (1 << 13) | (1 << 14);
const bits = (n, max = 15) => { let k = 0; for (let i = 0; i < max; i++) if (n & (1 << i)) k++; return k; };
const entier = (v) => (Number.isSafeInteger(v) && v >= 0 ? v : 0);
/** Choix des trois nuits : un chiffre en base 4 chacun (0 : pas encore). */
const choixDe = (c) => [c % 4, Math.floor(c / 4) % 4, Math.floor(c / 16) % 4];

/** Lit l'état. `peur` (0 à 3) : la boucle et les choix sombres assombrissent le quartier. */
export function lireArchive(journal) {
  const indices = entier(lirePref(journal, SUJETS.indices, 0)), boucle = entier(lirePref(journal, SUJETS.boucle, 0));
  const c = entier(lirePref(journal, SUJETS.choix, 0)), fins = entier(lirePref(journal, SUJETS.fins, 0)), resolu = lirePref(journal, SUJETS.resolu, false) === true;
  const choix = choixDe(c);
  let sombres = 0;
  if (c) { const ev = contenu().evenements; choix.forEach((k, i) => { if (k && ev[i].choix[k - 1].peur) sombres++; }); }
  return { indices, boucle, c, choix, fins, resolu, nb: bits(indices & ((1 << DECOR) - 1)), actif: indices > 0 || resolu, peur: resolu ? 0 : Math.min(3, boucle + sombres), a: (n) => !!(indices & (1 << n)) };
}

async function ecrire(ctx, valeurs) {
  try {
    for (const [k, v] of Object.entries(valeurs)) { const r = await reglerPref(ctx.journal, SUJETS[k], v); if (!r.saved) { ctx.confirmer(r, ''); return false; } }
    return true;
  } catch (e) { ctx.echec(e); return false; }
}

/** Fouille d'une cachette. @returns {{ texte: string, nouveau: boolean }} */
export function fouiller(A, idMeuble, { nuit, lanterne }) {
  const n = CACHETTES[idMeuble], d = contenu().indices[n];
  if (d === undefined) return { texte: '', nouveau: false };
  if ((d.nuit && !nuit) || (d.lanterne && !lanterne)) return { texte: d.jour, nouveau: false };
  return { texte: A.a(n) ? `${d.titre} : déjà dans votre carnet.` : d.court, nouveau: !A.a(n), n };
}
export const noter = (ctx, A, n) => ecrire(ctx, { indices: A.indices | (1 << n) });

/** La nuit qui attend un choix (index), ou -1. */
export function nuitEnAttente(A) {
  if (A.resolu) return -1;
  const ev = contenu().evenements;
  for (let i = 0; i < ev.length; i++) if (!A.choix[i]) return A.nb >= ev[i].seuil ? i : -1;
  return -1;
}
export function choisirNuit(ctx, A, i, k) {
  const ch = contenu().evenements[i].choix[k], c = A.c + (k + 1) * 4 ** i;
  return ecrire(ctx, { choix: c, ...(ch.indice !== undefined ? { indices: A.indices | (1 << ch.indice) } : {}) });
}

/** Conclusion : la fin obtenue. */
export function conclure(A, r) {
  const C = contenu(), S = C.solution;
  if (r.qui === 'malediction') return { fin: 0 };
  if (r.qui !== S.qui) return { fin: 1, nom: C.noms[r.qui] ?? '' };
  if (r.confident !== S.confident) return { fin: { mori: 2, haneda: 3, ishida: 4, personne: 5 }[r.confident] ?? 5 };
  const manque = r.comment !== S.comment ? 'comment' : r.pourquoi !== S.pourquoi ? 'pourquoi' : !A.a(13) ? 'lettre' : !A.a(14) ? 'taxi'
    : !(A.a(3) || A.choix[0] === 1) ? 'copie' : null;
  return manque ? { fin: 6, manque: C.manques[manque] } : { fin: 7 };
}
export function enregistrerFin(ctx, A, res) {
  const fins = A.fins | (1 << res.fin);
  if (res.fin === 7) return ecrire(ctx, { fins, resolu: true });
  return ecrire(ctx, { fins, boucle: A.boucle + 1, choix: 0, indices: A.indices & ~PROPRES_BOUCLE });
}
export function texteFin(res) {
  const f = contenu().fins[res.fin];
  return f.texte.replace('{x}', res.nom ?? res.manque ?? '');
}
/** Une réplique inhabituelle pour une action ordinaire, la nuit, quand la peur monte ; sinon null. */
export function bizarre(A, action, nuit) {
  if (!A.actif || A.resolu || A.peur < 2 || !nuit || Math.random() > 0.18) return null;
  return contenu().bizarre[action] ?? null;
}

// ——— Le carnet (panneau) ———
const REPONSES = {};
let DERNIERE = null;
/** @param o {{ ctx, A, h, para : (lignes) => <p>[], ml : (texte) => nœuds (furigana), rendre, dire }} */
export function panneau({ ctx, A, h, para, ml, rendre, dire }) {
  const C = contenu(), out = [];
  if (DERNIERE) {
    const f = C.fins[DERNIERE.fin];
    out.push(h('section', { class: 'mai-carnet mai-arch-fin', 'data-fin': String(DERNIERE.fin) }, h('h3', {}, `Fin : ${f.titre}`), para(texteFin(DERNIERE).split('\n')),
      DERNIERE.fin === 7 ? [para([C.badge]), h('h4', {}, C.vrai.titre), para(C.vrai.texte.split('\n'))] : para([C.recommence])));
  }
  out.push(para([C.intro]));
  if (A.boucle && !A.resolu) out.push(para([C.boucle, C.boucleN.replace('{x}', String(A.boucle))]));
  if (A.resolu && !DERNIERE) out.push(h('p', { class: 'mai-a-trouver' }, para([C.badge])));
  // la nuit en attente
  const i = nuitEnAttente(A);
  if (i >= 0) {
    const ev = C.evenements[i];
    out.push(h('section', { class: 'mai-carnet mai-arch-nuit', 'data-nuit': String(i) }, h('h3', {}, ev.titre), para([ev.texte]),
      h('p', {}, ev.choix.map((ch, k) => [h('button', { type: 'button', class: 'btn btn-secondaire', 'data-action': `nuit-${i}-${k}`,
        on: { click: async () => { if (await choisirNuit(ctx, A, i, k)) { dire(ch.suite); SONS.boite(); rendre(); } } } }, ch.libelle), ' ']))));
  }
  // les nuits passées
  const passees = A.choix.map((k, j) => (k ? [C.evenements[j], C.evenements[j].choix[k - 1]] : null)).filter(Boolean);
  if (passees.length) out.push(h('h3', {}, 'Les nuits'), passees.map(([ev, ch]) => h('details', { 'data-cle': `nuit-${ev.titre}` }, h('summary', {}, `${ev.titre} · ${ch.libelle}`), h('div', { class: 'mai-lecture' }, para([ev.texte, ch.suite])))));
  // indices
  const notes = C.indices.map((d, n) => (A.a(n) ? [d, n] : null)).filter(Boolean);
  out.push(h('h3', {}, `Notes (${A.nb} sur ${DECOR} dans le quartier et la maison)`),
    h('ul', { class: 'mai-livres' }, notes.map(([d, n]) => h('li', {}, h('details', { class: 'mai-livre', 'data-cle': `note-${n}` }, h('summary', {}, d.titre), h('div', { class: 'mai-lecture' }, para(d.long.split('\n'))))))));
  // fragments
  const frag = C.fragments.filter((f) => (f.seuil === 'fin' ? (A.fins & 0x7f) !== 0 : A.nb >= f.seuil));
  if (frag.length) out.push(h('h3', {}, 'Fragments'), h('ul', { class: 'mai-livres' }, frag.map((f, k) => h('li', {}, h('details', { class: 'mai-livre', 'data-cle': `frag-${k}` }, h('summary', {}, f.titre), h('div', { class: 'mai-lecture' }, para(f.texte.split('\n'))))))));
  // conclure
  if (!A.resolu && A.nb >= 8) {
    const groupes = Object.entries(C.questions).map(([q, [titre, opts]]) => h('fieldset', { class: 'mai-groupe' }, h('legend', {}, titre),
      h('div', { class: 'mai-choix-liste' }, opts.map(([v, lib]) => h('label', { class: REPONSES[q] === v ? 'mai-choix mai-choix-on' : 'mai-choix' },
        h('input', { type: 'radio', name: `arch-${q}`, value: v, checked: REPONSES[q] === v, 'data-choix': `arch-${q}:${v}`, on: { change: () => { REPONSES[q] = v; rendre(`[data-choix="arch-${q}:${v}"]`); } } }),
        h('span', { class: 'mai-choix-nom' }, ml(lib)))))));
    const pret = Object.keys(C.questions).every((q) => REPONSES[q]);
    out.push(h('h3', {}, 'Le soir des lanternes'), h('div', { class: 'mai-groupes' }, groupes),
      h('p', {}, h('button', { type: 'button', class: 'btn btn-principal', 'data-action': 'conclure', disabled: pret ? null : true,
        on: { click: async () => {
          const res = conclure(A, REPONSES);
          if (!(await enregistrerFin(ctx, A, res))) return;
          DERNIERE = res; for (const k of Object.keys(REPONSES)) delete REPONSES[k];
          CHOC = Date.now(); SONS.choc(); setTimeout(() => SONS.boite(res.fin === 7 ? 0 : 1), 1800);
          dire(`Fin : ${C.fins[res.fin].titre}.`); rendre('[data-action="conclure"], .mai-arch-fin h3');
        } } }, 'Refermer le carnet')));
  }
  if (A.fins) out.push(h('h3', {}, 'Fins'), h('ul', {}, C.fins.map((f, k) => h('li', {}, A.fins & (1 << k) ? f.titre : '……'))));
  return out;
}

// ——— Dans les pièces : traces (sous l'éclairage), voile (par-dessus) ———
let CHOC = 0;
const nuitDe = (s) => s.moment === 'nuit' || s.moment === 'soir';
/** Petites traces dans le décor, à leur place (cachettes de geometrie.js). */
export function traces(g, s, t) {
  const A = s.archive; if (!A) return;
  switch (s.piece) {
    case 'rue':
      R(g, 147, 68, 8, 11, '#D8CFAE'); R(g, 148, 70, 6, 1, '#8C8478'); R(g, 148, 72, 5, 1, '#8C8478'); R(g, 148, 75, 4, 1, '#A3302A'); R(g, 147, 79, 3, 2, '#C9BE9A');
      if (!A.a(0)) R(g, 70, 155, 3, 1, '#E8A0A8');
      if (nuitDe(s) && A.peur >= 1 && !A.resolu && t && (t % 23) < 0.6) { R(g, 92, 132, 4, 20, '#14101A'); R(g, 91, 128, 6, 5, '#14101A'); R(g, 93, 128, 2, 1, '#F2F2F2'); }
      break;
    case 'cinema':
      if (!A.a(2)) R(g, 140, 199, 2, 1, '#F7F0E0');
      if (nuitDe(s) && !A.resolu) { const k = t ? 0.5 + 0.5 * Math.sin(t * 1.3) : 1; R(g, 368, 2, 10, 6, '#1A1620'); R(g, 369, 3, 8, 4, `rgba(255,236,190,${(0.25 + 0.5 * k).toFixed(2)})`); }
      break;
    case 'bibliotheque':
      R(g, 158, 128, 30, 24, '#6E4226'); R(g, 158, 128, 30, 1, '#8A5A36');
      for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) { R(g, 160 + c * 9, 131 + r * 7, 8, 6, '#8A5A36'); R(g, 163 + c * 9, 134 + r * 7, 2, 1, '#E9C46A'); }
      R(g, 264, 14, 3, 7, '#A3302A');
      break;
    case 'musee':
      if (nuitDe(s)) { R(g, 230, 80, 4, 1, '#3A2A1A'); R(g, 231, 81, 3, 1, '#3A2A1A'); R(g, 232, 82, 2, 1, '#3A2A1A'); }
      break;
    case 'gare':
      R(g, 228, 34, 26, 20, '#B8865A'); R(g, 228, 34, 26, 1, '#D8A878');
      R(g, 231, 37, 8, 7, '#F2EBDC'); R(g, 241, 39, 9, 8, '#E9E0C8'); R(g, 234, 45, 8, 6, '#F7F0E0'); R(g, 234, 37, 1, 1, '#A3302A'); R(g, 245, 39, 1, 1, '#2E6E8E');
      break;
    case 'club':
      R(g, 100, 86, 12, 16, '#7A3A5A'); R(g, 102, 88, 4, 4, '#E9C46A'); R(g, 103, 88, 3, 3, '#7A3A5A'); R(g, 102, 95, 8, 1, '#D8B8C8'); R(g, 102, 98, 6, 1, '#D8B8C8');
      break;
    case 'salon':
      R(g, 70, 190, 24, 1, '#3A2A1A'); if (nuitDe(s) && !A.a(10)) R(g, 92, 189, 2, 1, '#5C3A24');
      break;
    case 'jardin':
      if (nuitDe(s)) { R(g, 198, 146, 20, 3, '#3A2E22'); R(g, 202, 145, 12, 1, '#4A3A2A'); }
      if (nuitDe(s) && A.peur >= 2 && !A.resolu && t && (t % 31) < 0.5) { R(g, 232, 128, 5, 20, '#F2EEE6'); R(g, 231, 124, 7, 5, '#14101A'); }
      break;
    case 'chambre':
      for (let k = 0; k < 9; k++) R(g, 272 + (k % 3) - (k > 4 ? 1 : 0), 42 + k * 4, 1, 4, '#8C7A5E');
      R(g, 273, 58, 3, 2, '#F2EBDC');
      break;
    default: break;
  }
}

/** Par-dessus la pièce : le crépuscule qui rougit, la nuit qui épaissit, et le fondu d'une fin. */
export function voile(g, s, t, W, H) {
  const A = s.archive; if (!A || A.resolu) return;
  const choc = CHOC ? (Date.now() - CHOC) / 1000 : 99;
  if (choc < 3.2) {
    const a = choc < 1.2 ? choc / 1.2 : 1 - (choc - 1.2) / 2;
    g.save(); g.globalAlpha = Math.max(0, Math.min(0.85, a * 0.85)); g.fillStyle = '#2A0608'; g.fillRect(0, 0, W, H);
    g.globalAlpha = Math.max(0, a * 0.5); g.fillStyle = '#8E1A16'; for (let x = 7; x < W; x += 53) g.fillRect(x + ((x * 13) % 7), 0, 1, H); g.restore();
    return;
  }
  if (!A.peur || !nuitDe(s)) return;
  g.save();
  const v = g.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, W * 0.62);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, `rgba(${A.peur >= 3 ? '58,6,10' : '40,10,14'},${(0.18 + A.peur * 0.12).toFixed(2)})`);
  g.fillStyle = v; g.fillRect(0, 0, W, H);
  if (A.peur >= 2) { g.globalAlpha = 0.05; g.fillStyle = '#000000'; for (let y = (t ? Math.floor(t * 8) % 3 : 0); y < H; y += 3) g.fillRect(0, y, W, 1); }
  if (A.peur >= 3 && t && (t % 17) < 0.35) { g.globalAlpha = 0.9; g.fillStyle = '#E8463C'; const x = s.piece === 'rue' ? 62 : 22, y = s.piece === 'rue' ? 105 : 140; g.fillRect(x, y, 1, 1); g.fillRect(x + 3, y, 1, 1); }
  g.restore();
}

// ——— Sons : cigales du soir, boîte à musique désaccordée, choc ———
let AC = null;
const ac = () => { try { AC = AC ?? new (window.AudioContext ?? window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); return AC; } catch { return null; } };
const actifs = new Set();
function sortie(a, vol) { const gn = a.createGain(); gn.gain.value = vol; gn.connect(a.destination); actifs.add(gn); return gn; }
export const SONS = {
  /** Cigales du soir : des appels qui descendent, « kana-kana-kana », à plusieurs voix. */
  cigales(duree = 7) {
    const a = ac(); if (!a) return; const out = sortie(a, 0.05), t0 = a.currentTime + 0.05;
    for (let v = 0; v < 3; v++) {
      let t = t0 + v * 1.7 + Math.random() * 0.6;
      while (t < t0 + duree) {
        const n = 7 + Math.floor(Math.random() * 6);
        for (let i = 0; i < n; i++) {
          const o = a.createOscillator(), gn = a.createGain(), f = 4400 - i * 55 - v * 120;
          o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(f * 0.93, t + 0.09);
          const vol = (1 - i / n) * (0.6 + 0.4 * Math.random());
          gn.gain.setValueAtTime(0, t); gn.gain.linearRampToValueAtTime(vol, t + 0.015); gn.gain.exponentialRampToValueAtTime(0.0008, t + 0.11);
          o.connect(gn).connect(out); o.start(t); o.stop(t + 0.13); t += 0.13 + i * 0.004;
        }
        t += 1.4 + Math.random() * 1.6;
      }
    }
    setTimeout(() => { out.disconnect(); actifs.delete(out); }, (duree + 1) * 1000);
  },
  /** Boîte à musique : une petite phrase en la mineur qui ralentit ; `faux` > 0 : les notes se désaccordent. */
  boite(faux = 1) {
    const a = ac(); if (!a) return; const out = sortie(a, 0.09);
    const notes = [76, 72, 69, 72, 74, 71, 67, 71, 72, 69, 64, 69, 71, 68, 64, 69];
    let t = a.currentTime + 0.1, pas = 0.32;
    notes.forEach((m, i) => {
      const f = 440 * 2 ** ((m - 69) / 12) * (1 + (faux ? (Math.random() - 0.5) * 0.012 * faux * (i / notes.length) : 0));
      for (const [mult, vol] of [[1, 1], [2.01, 0.25], [3.98, 0.08]]) {
        const o = a.createOscillator(), gn = a.createGain(); o.type = 'sine'; o.frequency.value = f * mult;
        gn.gain.setValueAtTime(0, t); gn.gain.linearRampToValueAtTime(vol, t + 0.005); gn.gain.exponentialRampToValueAtTime(0.0005, t + 1.6);
        o.connect(gn).connect(out); o.start(t); o.stop(t + 1.7);
      }
      t += pas; if (i > 9) pas *= 1.12;
    });
    setTimeout(() => { out.disconnect(); actifs.delete(out); }, (t - a.currentTime + 2) * 1000);
  },
  /** Un coup sourd, et une nappe qui monte puis se tait. */
  choc() {
    const a = ac(); if (!a) return; const out = sortie(a, 0.22), t = a.currentTime + 0.02;
    const o = a.createOscillator(), gn = a.createGain(); o.frequency.setValueAtTime(70, t); o.frequency.exponentialRampToValueAtTime(30, t + 0.8);
    gn.gain.setValueAtTime(1, t); gn.gain.exponentialRampToValueAtTime(0.001, t + 1.2); o.connect(gn).connect(out); o.start(t); o.stop(t + 1.3);
    for (const m of [61, 62, 68]) {
      const n = a.createOscillator(), gg = a.createGain(); n.type = 'triangle'; n.frequency.value = 440 * 2 ** ((m - 69) / 12);
      gg.gain.setValueAtTime(0, t); gg.gain.linearRampToValueAtTime(0.12, t + 1.4); gg.gain.linearRampToValueAtTime(0, t + 2.2); n.connect(gg).connect(out); n.start(t); n.stop(t + 2.3);
    }
    setTimeout(() => { out.disconnect(); actifs.delete(out); }, 2600);
  },
  arreter() { for (const gn of actifs) { try { gn.disconnect(); } catch { /* déjà coupé */ } } actifs.clear(); },
};
