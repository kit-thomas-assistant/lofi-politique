"""Lofi Politique · session française. Mélodies écrites en doubles croches.
Le chiffre avant chaque section indique sa première mesure, numérotée de zéro.
Les prises sont (mesure, début de la source, fin de la source) en secondes.
Une position après la seconde 70 renvoie à la deuxième bande pour Alger et Paris 2020.
"""
from dataclasses import dataclass

@dataclass(frozen=True)
class Song:
    bpm:int
    length:int
    key:str
    lead:str
    reply:str
    kit:str
    swing:float
    kick:tuple
    bass:tuple
    sections:tuple
    harmony:tuple
    bridge:tuple
    hook:tuple
    voice:tuple
    breaks:tuple
    texture:str

songs={}
def score(n,name,bpm,bars,band,swing,kick,bass,form,verse,bridge,melody,takes,breaks):
    def bars_of(stave):return tuple(' '.join(t.strip().split()) for t in stave.split('|'))
    def rhythm(a):return tuple(x.strip() for x in a.split('/'))
    v,b,h=map(bars_of,[verse,bridge,melody])
    assert len(v)==len(b)==len(h)==8 and all(len(q.split())==5 for q in v+b),name
    s=Song(bpm,round(bars*240/bpm),*band.split(),swing,rhythm(kick),rhythm(bass),
       tuple((int(k[:-1]),k[-1]) for k in form.split()),v,b,h,tuple(takes),tuple(breaks),name)
    end=0
    for bar,x,y in takes:
        assert bar*240/bpm>=end and x<y,(name,bar)
        end=bar*240/bpm+y-x
    assert end<s.length-2
    songs[n]=s

# Le pont quitte l'accord majeur par une sous-dominante mineure.
score(1,'Les quais en rouge',78,44,'pno2 sax vib brush',.122,'0 6 10 / 0 3 9 14','0 7 11 / 0 6 10 14',
 '0O 2V 6C 10V 15D 16B 24S 28C 32V 36R 42E',
 'F2 A3 C4 E4 G4 | A2 G3 B3 C#4 F4 | D2 F3 A3 C4 E4 | C2 E3 G3 A3 D4 | Bb2 A3 C4 D4 F4 | Bb2 Ab3 C4 Db4 F4 | A2 G3 C4 E4 G4 | C2 Bb3 D4 E4 A4',
 'Bb2 D3 F3 A3 C4 | Bb2 Db3 F3 G3 C4 | A2 C4 E4 G4 B4 | D2 C4 Eb4 F#4 A4 | G2 Bb3 D4 F4 A4 | C2 Bb3 D4 E4 G4 | F2 C4 E4 G4 A4 | C2 G3 Bb3 Db4 E4',
 '0:A4:5 7:G4:2 10:C5:4|1:B4:2 5:A4:6 14:G4:1|0:F4:5 7:A4:2 10:E4:4|2:D4:7 12:E4:3|0:F4:3 5:D5:4 10:C5:3|1:Ab4:4 7:F4:6|2:G4:4 9:C5:3 13:A4:2|2:Bb4:5 9:G4:2 12:E4:2',
 [(2,0,12.23),(10,12.23,26.325),(28,26.325,38.98),(37,8.565,12.23)],
 [(4,12,16),(5,0,11),(14,9,16),(23,11,16),(37,0,9),(41,12,16)])

score(2,'Le bleu des faïences',71,38,'ny harp pno jaz',.058,'0 5 10 / 0 6 9 13','0 10 / 0 5 9 14',
 '0O 3V 6C 10S 14D 16B 24V 27S 32R 36E',
 'E2 G3 B3 D4 F#4 | F2 A3 C4 E4 G4 | D2 F3 A3 C4 E4 | E2 G#3 B3 D4 F4 | A2 G3 B3 C4 E4 | G2 G3 B3 D4 F4 | F2 A3 C4 E4 G4 | E2 G#3 B3 D4 F4',
 'C2 E3 G3 B3 D4 | B2 A3 C4 D4 F4 | A2 G3 B3 C4 E4 | G2 F3 A3 B3 D4 | F2 E3 A3 C4 E4 | D2 F3 A3 C4 E4 | B2 A3 D4 E4 F4 | E2 G#3 B3 D4 F4',
 '0:B4:4 6:A4:1 7:G4:4 14:F#4:1|0:F4:5 8:A4:3 12:G4:2|1:F4:3 5:E4:2 10:D4:5|0:E4:7 10:F4:2 13:G#4:1|0:A4:5 6:E5:2 9:C5:5|3:B4:4 10:G4:4|0:A4:4 6:G4:3 11:F4:3|0:G#4:6 10:F4:2 13:E4:3',
 [(2,1.40,5.31),(14,70,74.66),(25,1.40,5.31)],
 [(2,4,14),(7,12,16),(14,0,14),(23,8,16),(29,10,14),(35,13,16)])

score(3,'Les lumières du fleuve',86,48,'rh vib steel funk',.085,'0 3 6 11 / 0 7 9 14','0 3 8 11 / 0 7 10 14',
 '0O 2V 8C 12S 16V 22D 24B 32S 36R 40C 46E',
 'A2 G#3 B3 C#4 E4|C#2 B3 D#4 E4 G#4|D2 F#3 A3 C#4 E4|E2 G#3 B3 C#4 F#4|F#2 A3 C#4 E4 G#4|B2 A3 D#4 F#4 A4|D2 F#3 A3 B3 E4|E2 G#3 B3 D4 F#4',
 'F#2 A3 C#4 E4 G#4|C#2 G#3 B3 E4 F#4|D2 A3 C#4 E4 F#4|A2 G#3 B3 C#4 E4|B2 F#3 A3 C#4 D4|C#2 G#3 B3 C#4 E4|D2 F3 A3 B3 E4|E2 G#3 B3 D4 F4',
 '0:C#5:2 3:E5:2 6:B4:4 13:A4:2|1:G#4:5 10:E4:3|0:F#4:5 6:A4:3 10:C#5:4|2:B4:2 6:G#4:6|0:A4:3 4:C#5:4 11:E5:3|0:D#5:5 8:B4:2 12:F#4:3|2:A4:4 9:F#4:5|1:E4:2 5:B4:3 11:D5:3',
 [(2,.54,15.43),(16,15.44,31.85),(36,54.78,59.99)],
 [(3,6,12),(15,12,16),(19,6,16),(20,0,9),(31,8,16),(39,10,16)])

score(4,'Les bancs de novembre',68,40,'pno ny glass brush',.071,'0 10 / 0 6 11','0 9 / 0 6 12',
 '0O 2V 6D 8C 12S 16V 20B 28D 30S 34R 38E',
 'B2 A3 C#4 D4 F#4|A2 G3 B3 C#4 F#4|G2 B3 D4 F#4 A4|D2 F#3 A3 C#4 E4|E2 G3 B3 D4 F#4|B2 F#3 A3 D4 E4|C#2 G3 B3 D4 E4|F#2 A#3 C#4 E4 G4',
 'G2 B3 D4 E4 A4|F#2 A3 C#4 E4 A4|E2 G3 B3 D4 F#4|A2 G3 B3 C#4 E4|D2 A3 C#4 E4 F#4|D2 A3 C4 E4 F#4|G2 G3 B3 D4 A4|F#2 A#3 C#4 E4 G4',
 '0:D5:8 11:C#5:3|1:B4:4 6:A4:8|3:F#4:4 9:G4:3 13:B4:2|1:A4:9|2:E4:3 8:G4:4 13:F#4:2|0:D4:6 11:F#4:3|2:E4:2 6:D4:6|2:C#4:6 10:A#3:3',
 [(2,22.8,31.24),(7,31.24,36.755),(16,0,3.95),(21,4.40,18.53)],
 [(4,9,16),(7,0,14),(15,10,16),(16,1,6),(24,10,16),(33,0,7)])

score(5,'Les fenêtres allumées',82,48,'fm organ mar funk',.098,'0 3 7 10 15 / 0 6 8 13','0 3 7 10 14 / 0 4 6 10 13',
 '0O 2D 4C 8V 15S 19V 22D 24B 32C 36S 40R 46E',
 'Ab2 G3 Bb3 C4 Eb4|C2 G3 Bb3 D4 Eb4|Db2 F3 Ab3 C4 Eb4|Eb2 G3 Bb3 C4 F4|F2 Ab3 C4 Eb4 G4|Eb2 G3 Bb3 Db4 F4|Db2 Ab3 C4 Eb4 F4|Eb2 Ab3 Bb3 Db4 F4',
 'Bb2 Ab3 C4 Db4 F4|Eb2 G3 Bb3 Db4 F4|C2 Bb3 D4 Eb4 G4|F2 A3 C4 Eb4 G4|Bb2 Ab3 C4 Db4 F4|B2 A3 B3 D4 F4|C2 G3 Bb3 D4 Eb4|Eb2 G3 Bb3 Db4 F4',
 '2:Eb4:2 5:Ab4:3 9:G4:2 13:C5:2|0:Bb4:5 8:G4:2 13:Eb4:2|1:Ab4:3 6:C5:4 12:Eb5:2|0:G4:5 8:Bb4:3|0:C5:3 4:Eb5:2 9:Ab4:5|2:G4:4 11:F4:2 14:Eb4:1|0:F4:5 8:Ab4:3 12:Eb4:2|0:Db4:3 7:Bb3:4 14:G3:2',
 [(2,.94,6.51),(8,24.38,40.82),(19,40.82,44.36),(30,57.47,59.96),(39,.94,6.51)],
 [(2,0,15),(13,9,16),(18,8,16),(21,4,16),(31,6,15),(39,5,14)])

score(6,'La balance',73,46,'pno vib sax jaz',.135,'0 9 / 0 7 11 14','0 8 14 / 0 6 11',
 '0O 2V 5C 8V 12D 14V 19S 24B 32D 33V 39R 44E',
 'C2 Eb3 G3 Bb3 D4|Bb2 D3 F3 A3 C4|Ab2 C4 Eb4 G4 Bb4|G2 Bb3 D4 F4 A4|F2 Ab3 C4 Eb4 G4|Eb2 G3 Bb3 D4 F4|D2 F3 Ab3 C4 Eb4|G2 F3 Ab3 B3 D4',
 'Ab2 G3 Bb3 C4 Eb4|G2 F3 A3 Bb3 D4|F2 C4 Eb4 G4 Ab4|Bb2 Ab3 C4 D4 F4|Eb2 G3 Bb3 D4 F4|Ab2 G3 C4 Eb4 F4|D2 F3 Ab3 C4 E4|G2 F3 Ab3 B3 D4',
 '3:G4:4 10:Eb4:5|0:D4:6 9:F4:3|0:C4:9 11:Eb4:4|1:G4:3 7:Bb4:5|2:Ab4:8 12:G4:1|0:F4:5 10:Eb4:3|0:D4:9|3:B3:4 10:G3:6',
 [(2,0,7.08),(8,7.1,18.38),(14,18.38,32.44),(24,32.44,42.735),(33,42.735,59.035)],
 [(2,0,9),(11,4,14),(18,0,12),(23,11,16),(26,4,8),(37,3,14)])

score(7,'Le retour antenne',76,40,'organ ny rh funk',.146,'0 7 10 / 0 5 9 15','0 7 10 / 0 6 14',
 '0O 2D 5V 12C 16B 20D 22V 26S 30B 34R 38E',
 'F#2 A3 C#4 E4 G#4|E2 G#3 B3 C#4 E4|D2 F#3 A3 C#4 E4|C#2 B3 D4 E#4 G#4|B2 A3 C#4 D4 F#4|F#2 A3 C#4 E4 G#4|G2 B3 D4 F#4 A4|C#2 B3 D4 E#4 A4',
 'D2 A3 C#4 E4 F#4|D2 A3 C4 E4 F#4|C#2 G#3 B3 E4 F#4|G#2 F#3 A3 B3 D4|B2 A3 C#4 D4 F#4|D2 F#3 A3 C#4 E4|C#2 G#3 B3 D4 F#4|C#2 G#3 B3 D4 E#4',
 '0:C#4:8 11:E4:3|1:B3:3 6:C#4:6|0:A3:6 9:E4:3|3:D4:4 10:C#4:5|0:F#4:4 7:E4:2 11:D4:4|1:C#4:8|3:B3:4 8:A3:3 13:G3:2|0:G#3:8',
 [(2,0,7.65),(6,8.35,27.205),(13,27.205,46.25),(22,48.68,58.12)],
 [(3,6,16),(12,8,16),(20,2,16),(23,11,16),(24,0,15),(35,12,16)])

score(8,'Sur le toit du monde',84,50,'mar ny pno2 jaz',.054,'0 3 6 10 / 0 3 7 11 14','0 6 10 14 / 0 3 9 11',
 '0O 2V 6C 10S 14D 16B 24V 30C 34V 39D 40S 44R 48E',
 'D2 F#3 A3 C#4 E4|G2 F#3 A3 B3 D4|F#2 A3 C#4 E4 G#4|B2 A3 C#4 D#4 F#4|E2 G3 B3 D4 F#4|A2 G3 B3 C#4 E4|D2 F#3 A3 B3 E4|A2 G3 B3 D4 F#4',
 'B2 A3 C#4 D4 F#4|A2 G3 B3 C#4 E4|G2 B3 D4 E4 F#4|F#2 A#3 C#4 E4 G4|E2 G3 B3 C#4 F#4|G2 G3 B3 D4 A4|F#2 A3 C#4 E4 G#4|A2 G3 B3 D4 F#4',
 '0:D4:2 3:F#4:3 7:A4:2 10:E4:5|2:G4:4 9:B4:4|0:A4:3 6:C#5:2 11:E5:4|1:D#5:6 10:B4:3|0:G4:2 3:E4:3 6:F#4:3 10:B4:3|2:A4:2 6:E4:4 13:G4:2|1:F#4:4 7:D4:2 11:B3:4|2:D4:4 10:E4:3',
 [(2,28.595,35.64),(7,35.64,40.35),(16,40.35,53.79),(24,3.015,14.435),(34,14.435,28.595)],
 [(3,1,14),(7,0,8),(15,8,16),(19,12,16),(28,8,16),(35,11,16),(43,9,16)])

score(9,'Les deux rives',70,42,'rh steel harp brush',.098,'0 6 11 / 0 8 14','0 8 11 / 0 5 10 14',
 '0O 3V 6S 10D 12V 18C 22B 30S 34R 40E',
 'G2 Bb3 D4 F4 A4|D2 A3 C4 E4 F4|Eb2 G3 Bb3 D4 F4|Bb2 A3 C4 D4 F4|C2 Eb3 G3 Bb3 D4|D2 F#3 A3 C4 Eb4|G2 Bb3 D4 F4 A4|F2 A3 C4 Eb4 G4',
 'Eb2 G3 Bb3 D4 F4|F2 A3 C4 Eb4 G4|G2 Bb3 D4 F4 A4|Bb2 Ab3 C4 D4 F4|Eb2 G3 C4 D4 F4|Eb2 Gb3 Bb3 C4 F4|D2 G3 A3 C4 E4|D2 F#3 A3 C4 Eb4',
 '0:G4:6 9:D5:5|1:C5:4 6:A4:6|2:Bb4:4 10:F4:5|0:D4:7 12:F4:3|1:G4:3 7:Eb4:6|4:F#4:3 9:A4:5|0:G4:7 12:D4:2|2:F4:3 9:Eb4:6',
 [(3,1.77,9.58),(12,9.625,25.015),(21,25.015,41.59)],
 [(5,0,9),(11,4,16),(15,12,16),(21,10,15),(25,1,16),(33,0,8)])

score(10,'Champ contrechamp',89,48,'fm pulse vib funk',.124,'0 7 11 14 / 0 3 6 10','0 3 6 11 / 0 7 9 14',
 '0O 2V 4C 8S 12D 14V 18B 26S 30D 32C 36B 40R 46E',
 'C#2 E3 G#3 B3 D#4|D#2 F#3 A#3 C#4 F#4|E2 G#3 B3 D#4 F#4|G#2 F#3 A3 C4 D#4|A2 G#3 B3 C#4 E4|G#2 F#3 B3 D#4 F#4|F#2 A3 C#4 E4 G#4|B2 A3 C#4 D#4 G#4',
 'E2 G#3 B3 D#4 F#4|D2 F#3 A3 C#4 E4|C#2 G#3 B3 D#4 E4|G#2 F#3 A3 C4 Eb4|A2 G#3 B3 C#4 E4|B2 A3 C#4 D#4 F#4|C#2 E3 G#3 B3 D#4|B2 G#3 B3 D#4 F#4',
 '0:E4:3 7:G#4:2 10:B4:4|2:A#4:2 6:F#4:3 13:D#4:2|0:E4:3 7:G#4:2 10:B4:4|1:C5:4 8:A4:2 13:G#4:2|0:C#5:4 8:B4:2 11:E4:3|1:F#4:3 6:G#4:4|0:A4:2 3:C#5:3 10:B4:3|0:G#4:4 6:F#4:4 12:D#4:3',
 [(2,0,3.535),(14,3.56,10.96),(30,10.965,16.25),(39,0,3.54)],
 [(2,1,12),(7,8,16),(15,5,13),(25,10,15),(30,8,16),(39,0,13)])

score(11,'Une phrase qui revient',80,48,'rh mar sax jaz',.116,'0 6 8 11 / 0 5 10 14','0 6 10 / 0 6 8 11 14',
 '0O 2V 7C 10V 15S 19D 20B 28V 32C 36S 40R 46E',
 'Bb2 A3 C4 D4 F4|G2 Bb3 D4 F4 A4|C2 Eb3 G3 Bb3 D4|F2 A3 C4 Eb4 G4|D2 F3 A3 C4 E4|G2 F3 A3 B3 Eb4|C2 G3 Bb3 D4 Eb4|F2 A3 C4 Eb4 G4',
 'Eb2 G3 Bb3 D4 F4|Eb2 Gb3 Bb3 C4 F4|D2 F3 A3 C4 F4|G2 F3 A3 B3 D4|C2 Eb3 G3 Bb3 D4|Db2 F3 Ab3 C4 Eb4|D2 F3 A3 C4 E4|F2 A3 C4 Eb4 G4',
 '0:D5:2 3:C5:2 6:Bb4:5|0:D5:2 3:C5:2 6:Bb4:2 10:G4:4|0:D5:2 3:C5:2 6:Bb4:4 13:Eb5:2|1:C5:5 10:A4:5|0:F4:2 3:A4:2 6:C5:4|0:F4:2 3:G4:2 6:B4:4 11:Eb5:3|0:G4:3 7:Bb4:3 12:D5:2|1:Eb5:4 9:C5:2 12:A4:2',
 [(2,2.95,15.85),(10,15.85,23.1),(13,23.125,26.8),(20,26.8,35.68),(28,35.68,47.78),(40,47.845,55.952)],
 [(6,0,10),(10,0,7),(13,0,6),(20,0,6),(28,0,7),(40,0,7),(43,12,16)])

score(12,'Sur le palier',88,46,'pulse pno2 fm funk',.17,'0 3 7 11 14 / 0 6 9 10','0 3 7 11 / 0 6 10 13',
 '0O 3V 6S 10D 12C 18B 26S 30V 32D 34C 38R 44E',
 'D2 F3 A3 C4 E4|F2 A3 C4 E4 G4|G2 Bb3 D4 F4 A4|C2 Bb3 D4 E4 G4|D2 F3 A3 C4 E4|F2 A3 C4 D4 G4|Bb2 A3 C4 D4 F4|A2 G3 Bb3 C#4 E4',
 'G2 Bb3 D4 F4 A4|A2 G3 Bb3 C#4 E4|Bb2 F3 A3 C4 D4|C2 G3 Bb3 D4 E4|D2 A3 C4 E4 F4|E2 G3 Bb3 D4 F4|A2 G3 B3 D4 E4|A2 G3 Bb3 C#4 E4',
 '0:F4:3 3:E4:1 7:D4:6|3:A3:2 8:C4:4 14:E4:1|0:F4:4 7:D4:4 13:Bb3:1|0:C4:5 10:G4:3|0:F4:3 3:E4:1 7:D4:5|3:A4:4 10:C5:5|0:Bb4:3 6:A4:2 11:F4:3|0:E4:4 7:C#4:6',
 [(3,.50,8.65),(10,8.68,14.4),(31,8.68,12.41)],
 [(4,9,14),(9,8,16),(10,0,14),(17,11,16),(25,8,16),(31,0,8),(37,6,16)])

score(13,'Les chaises retournées',66,42,'pno glass ny brush',.032,'0 11 / 0 7 10','0 10 / 0 8 14',
 '0O 2V 6D 8V 12C 16B 24D 26V 32S 36R 40E',
 'E2 G3 B3 D4 F#4|D2 F#3 A3 C4 E4|C2 E3 G3 B3 D4|B2 D3 F#3 A3 E4|A2 G3 B3 C4 E4|G2 G3 B3 D4 F#4|F#2 A3 C4 E4 G4|B2 A3 C4 D#4 F#4',
 'C2 E3 G3 B3 D4|A2 G3 B3 C4 E4|D2 F#3 B3 D4 E4|G2 G3 B3 D4 F#4|C2 E3 G3 B3 D4|C2 Eb3 G3 A3 D4|B2 A3 B3 E4 F#4|B2 A3 C4 D#4 F#4',
 '0:E5:8 12:B4:3|2:A4:8|3:G4:6 11:E4:4|0:F#4:9 13:D4:2|0:E4:7 12:G4:3|2:B4:4 10:A4:5|0:G4:9|3:F#4:6 12:D#4:2',
 [(2,0,12.65),(8,12.65,21.875),(16,21.875,36.55),(26,73.16,89.995)],
 [(4,10,16),(9,9,16),(10,0,7),(19,5,16),(24,0,16),(30,0,11),(39,7,16)])
