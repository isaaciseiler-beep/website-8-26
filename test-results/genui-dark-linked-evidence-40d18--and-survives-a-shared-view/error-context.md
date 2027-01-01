# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: genui.spec.ts >> dark: linked evidence keeps local controls and survives a shared view
- Location: tests/e2e/genui.spec.ts:74:38

# Error details

```
Test timeout of 60000ms exceeded.
```

```
Error: locator.fill: Test timeout of 60000ms exceeded.
Call log:
  - waiting for getByRole('textbox', { name: 'Explore', exact: true })

```

# Page snapshot

```yaml
- generic [active] [ref=e1]:
  - banner [ref=e2]:
    - link "IIS home" [ref=e3] [cursor=pointer]:
      - /url: /
      - generic [ref=e4]: IIS
    - button "Toggle menu" [ref=e5] [cursor=pointer]:
      - generic:
        - img
  - main [ref=e9]:
    - heading "Isaac Seiler" [level=1] [ref=e10]
    - generic:
      - generic:
        - region "Ask about Isaac":
          - generic [ref=e13]:
            - button "Send" [disabled] [ref=e14]:
              - img [ref=e15]
            - textbox "Ask anything about Isaac" [ref=e17]
            - generic [ref=e18]:
              - img [ref=e19]
              - img [ref=e21]
            - img [ref=e23]
            - button "Ask out loud" [ref=e25] [cursor=pointer]:
              - img [ref=e26]
          - status [ref=e29]
          - group "Questions to ask":
            - button "Where should I start with Isaac?" [ref=e30] [cursor=pointer]:
              - generic [ref=e31]: Where should I start with Isaac?
    - generic [ref=e32]:
      - region "Work" [ref=e33]:
        - generic [ref=e34]:
          - generic [ref=e35]:
            - article [ref=e36]:
              - link "Helping Shape OpenAI’s Products Before Launch, 2025" [ref=e37] [cursor=pointer]:
                - /url: /projects/openai-product-testing-and-feedback
                - generic [ref=e40]: Helping Shape OpenAI’s Products Before Launch
            - article [ref=e41]:
              - link "Building a Congressional Operation from Scratch, 2023" [ref=e42] [cursor=pointer]:
                - /url: /projects/congressional-office-setup-100-day-report
                - generic [ref=e45]: Building a Congressional Operation from Scratch
            - article [ref=e46]:
              - link "Mapping the Rise of AI Across State Government, 2025" [ref=e47] [cursor=pointer]:
                - /url: /projects/artificial-intelligence-in-state-government-index
                - generic [ref=e50]: Mapping the Rise of AI Across State Government
          - link "Projects" [ref=e51] [cursor=pointer]:
            - /url: /work
            - text: Projects
            - generic [ref=e52]:
              - img [ref=e53]
              - img [ref=e55]
      - region "Photos" [ref=e57]:
        - heading "Photos" [level=2] [ref=e58]
        - group "Photo albums. Use the arrow keys to move through them." [ref=e59]:
          - generic [ref=e60]:
            - link "Portugal photos" [ref=e61] [cursor=pointer]:
              - /url: /photos?album=Portugal
            - link "Taiwan photos" [ref=e62] [cursor=pointer]:
              - /url: /photos?album=Taiwan
            - link "New Zealand photos" [ref=e63] [cursor=pointer]:
              - /url: /photos?album=NewZealand
            - link "Thailand photos" [ref=e64] [cursor=pointer]:
              - /url: /photos?album=Thailand
            - link "Korea photos" [ref=e65] [cursor=pointer]:
              - /url: /photos?album=Korea
            - link "Iceland photos" [ref=e66] [cursor=pointer]:
              - /url: /photos?album=Iceland
            - link "Washington, D.C. photos" [ref=e67] [cursor=pointer]:
              - /url: /photos?album=washington-dc
            - link "Kazakhstan & Kyrgyzstan photos" [ref=e68] [cursor=pointer]:
              - /url: /photos?album=kz-kyrgz
            - link "Vietnam photos" [ref=e69] [cursor=pointer]:
              - /url: /photos?album=Vietnam
            - link "Matsu photos" [ref=e70] [cursor=pointer]:
              - /url: /photos?album=TaiwanStrait
            - link "Missouri photos" [ref=e71] [cursor=pointer]:
              - /url: /photos?album=missouri
            - link "British Columbia photos" [ref=e72] [cursor=pointer]:
              - /url: /photos?album=british-columbia
            - link "Hong Kong photos" [ref=e73] [cursor=pointer]:
              - /url: /photos?album=HongKong
            - link "Australia photos" [ref=e74] [cursor=pointer]:
              - /url: /photos?album=Australia
            - link "Indonesia photos" [ref=e75] [cursor=pointer]:
              - /url: /photos?album=Indonesia
            - link "Mongolia photos" [ref=e76] [cursor=pointer]:
              - /url: /photos?album=mongolia
            - link "Japan photos" [ref=e77] [cursor=pointer]:
              - /url: /photos?album=Japan
            - link "Washington State photos" [ref=e78] [cursor=pointer]:
              - /url: /photos?album=washington-state
            - link "Canary Islands photos" [ref=e79] [cursor=pointer]:
              - /url: /photos?album=GranCanaria
        - generic [ref=e80]:
          - paragraph [ref=e81]:
            - generic [ref=e82]: Portugal
            - generic [ref=e83]: Taiwan
            - generic [ref=e84]: New Zealand
            - generic [ref=e85]: Thailand
            - generic [ref=e86]: Korea
            - generic [ref=e87]: Iceland
            - generic [ref=e88]: Washington, D.C.
            - generic [ref=e89]: Kazakhstan & Kyrgyzstan
            - generic [ref=e90]: Vietnam
            - generic [ref=e91]: Matsu
            - generic [ref=e92]: Missouri
            - generic [ref=e93]: British Columbia
            - generic [ref=e94]: Hong Kong
            - generic [ref=e95]: Australia
            - generic [ref=e96]: Indonesia
            - generic [ref=e97]: Mongolia
            - generic [ref=e98]: Japan
            - generic [ref=e99]: Washington State
            - generic [ref=e100]: Canary Islands
          - link "Photos" [ref=e101] [cursor=pointer]:
            - /url: /photos
            - text: Photos
            - generic [ref=e102]:
              - img [ref=e103]
              - img [ref=e105]
      - region "Music" [ref=e107]:
        - generic [ref=e108]:
          - heading "Music" [level=2] [ref=e109]
          - group "Records. Use the arrow keys to flip through them." [ref=e111]:
            - generic [ref=e112]:
              - generic [ref=e113]:
                - link "gutta child by Gabriel Jacoby, on TIDAL" [ref=e114] [cursor=pointer]:
                  - /url: https://tidal.com/search?q=Gabriel%20Jacoby%20gutta%20child
                  - generic [ref=e116]:
                    - generic [ref=e117]: gutta child
                    - generic [ref=e118]: Gabriel Jacoby
                - link [ref=e119] [cursor=pointer]:
                  - /url: https://tidal.com/search?q=Doja%20Cat%20GIRLJUNK%20MIXTAPE
                  - generic [ref=e121]:
                    - generic [ref=e122]: GIRLJUNK MIXTAPE
                    - generic [ref=e123]: Doja Cat
                - link [ref=e124] [cursor=pointer]:
                  - /url: https://tidal.com/search?q=Isaia%20Huron%20Basement%2C%20floored
                  - generic [ref=e126]:
                    - generic [ref=e127]: Basement, floored
                    - generic [ref=e128]: Isaia Huron
                - link [ref=e129] [cursor=pointer]:
                  - /url: https://tidal.com/search?q=Arno%20Sacco%20Blue%20Boy
                  - generic [ref=e131]:
                    - generic [ref=e132]: Blue Boy
                    - generic [ref=e133]: Arno Sacco
                - link [ref=e134] [cursor=pointer]:
                  - /url: https://tidal.com/search?q=Ambr%C3%A9%20PEYOTE
              - paragraph:
                - generic: gutta child Gabriel Jacoby
                - generic: GIRLJUNK MIXTAPE Doja Cat
                - generic: Basement, floored Isaia Huron
                - generic: Blue Boy Arno Sacco
                - generic: Gold Cleo Sol
                - generic: A New Thing Madison Ryann Ward
                - generic: linknb Kelela
                - generic: SISTER Frost Children
                - generic: Club Shy Room 2 Shygirl
                - generic: CORINIAN TiaCorine
                - generic: PINE James Savage
                - generic: Mr. Lovebomb Isaia Huron
                - generic: "#N/A Nisennenmondai"
                - generic: Detour Samara Cyn
                - generic: Catch n' Release Fana Hues
                - generic: Algorithm Lucky Daye
                - generic: Forest in the City UMI
                - generic: BACKWARD Jordan Ward
                - generic: we owe you an explanation PARTYOF2, Jadagrace, SWIM
                - generic: I'LL FINISH THE LYRICS LATER Isaia Huron
                - generic: PARADIGM Avara, Deb Fan
                - generic: BARE SUGAR Ragz Originale
                - generic: NEW BITCH Cakes da Killa
                - generic: Break Me In Joyce Wrice
                - generic: PEYOTE Ambré
            - generic [ref=e136]: gutta child by Gabriel Jacoby
```

# Test source

```ts
  1   | import { expect, test } from '@playwright/test';
  2   | 
  3   | // Cases own their pages, requests and preferences; keep matrix workers independent.
  4   | test.describe.configure({mode:'parallel'});
  5   | const taiwan='fulbright-focus-group-sponsored-by-openai';
  6   | const policy='artificial-intelligence-in-state-government-index';
  7   | const block=(kind:string,layout:string,projectIds:string[]=[])=>({kind,layout,projectIds,albumIds:[],states:[],region:'All',metric:'compositeScore',section:0,focus:'overview',search:'',expanded:false,band:null});
  8   | const directPlan=(request:{current:object;revision:number;contentVersion:string})=>({...request.current,revision:request.revision,contentVersion:request.contentVersion,source:'local',layout:'detail',projectIds:[taiwan],albumIds:[]});
  9   | 
  10  | test('a direct generated composition renders multiple subjects before a slow configuration probe completes',async({page})=>{
  11  |   let releaseConfiguration!:()=>void;
  12  |   const configuration=new Promise<void>(resolve=>{releaseConfiguration=resolve;});
  13  |   let compositionRequests=0;
  14  |   await page.route('**/api/intent',async route=>{
  15  |     const request=route.request().postDataJSON();
  16  |     await route.fulfill({json:{plan:directPlan(request),needsComposition:true,composerConfigured:true}});
  17  |   });
  18  |   await page.route('**/api/compose',async route=>{
  19  |     if(route.request().method()==='GET'){
  20  |       await configuration;
  21  |       await route.fulfill({json:{configured:true}}).catch(()=>{});return;
  22  |     }
  23  |     compositionRequests++;
  24  |     const request=route.request().postDataJSON();
  25  |     const composition={blocks:[{...block('story','project-process',[taiwan]),focus:'process',section:1},{...block('story','project-outcomes',[policy]),focus:'outcomes'}]};
  26  |     await route.fulfill({contentType:'application/x-ndjson',body:JSON.stringify({type:'composition',composition,revision:request.revision,contentVersion:request.contentVersion,partial:false,model:'browser-contract-fixture'})+'\n'});
  27  |   });
  28  |   await page.setViewportSize({width:390,height:844});
  29  |   await page.goto('/');
  30  |   const input=page.getByRole('textbox',{name:'Explore',exact:true});
  31  |   await input.fill('Connect Isaac’s Taiwan program and AI policy research');await input.press('Escape');await input.press('Enter');
  32  |   try{
  33  |     await expect(page.getByRole('region',{name:'Project explorer'})).toHaveCount(2);
  34  |     await expect.poll(()=>compositionRequests).toBe(1);
  35  |     await expect(page.locator('[data-layout="project-process"]')).toContainText('AI literacy in Taiwan');
  36  |     await expect(page.locator('[data-layout="project-outcomes"]')).toContainText('AI in state government');
  37  |     await expect(page.getByRole('button',{name:'Explore',exact:true})).not.toHaveAttribute('aria-busy','true');
  38  |     expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  39  |   }finally{releaseConfiguration();}
  40  | });
  41  | 
  42  | test('a manual control change survives an aborted delayed generated response',async({page})=>{
  43  |   let releaseComposition!:()=>void;
  44  |   let startedComposition!:()=>void;
  45  |   let finishedComposition!:()=>void;
  46  |   const compositionFinished=new Promise<void>(resolve=>{finishedComposition=resolve;});
  47  |   const compositionReady=new Promise<void>(resolve=>{startedComposition=resolve;});
  48  |   const compositionGate=new Promise<void>(resolve=>{releaseComposition=resolve;});
  49  |   await page.route('**/api/intent',async route=>{
  50  |     const request=route.request().postDataJSON();
  51  |     await route.fulfill({json:{plan:{...directPlan(request),layout:'work',projectIds:[policy]},needsComposition:true,composerConfigured:true}});
  52  |   });
  53  |   await page.route('**/api/compose',async route=>{
  54  |     if(route.request().method()==='GET'){await route.fulfill({json:{configured:true}});return;}
  55  |     const request=route.request().postDataJSON();startedComposition();await compositionGate;
  56  |     await route.fulfill({contentType:'application/x-ndjson',body:JSON.stringify({type:'composition',composition:{blocks:[block('contact','contact-card')]},revision:request.revision,contentVersion:request.contentVersion,partial:false,model:'browser-contract-fixture'})+'\n'}).catch(()=>{});
  57  |     finishedComposition();
  58  |   });
  59  |   await page.goto('/');
  60  |   const input=page.getByRole('textbox',{name:'Explore',exact:true});
  61  |   await input.fill('Compare California and Washington');await input.press('Escape');await input.press('Enter');
  62  |   await compositionReady;
  63  |   await page.getByRole('combobox',{name:'Benchmark measure'}).selectOption('preparednessScore');
  64  |   releaseComposition();
  65  |   await compositionFinished;
  66  |   await expect(page.getByRole('article',{name:'California score'})).toContainText('75.0');
  67  |   await expect(page.getByRole('button',{name:'Explore',exact:true})).not.toHaveAttribute('aria-busy','true');
  68  |   await expect(page.getByRole('region',{name:'Contact'})).toHaveCount(0);
  69  |   // A new draft still leaves the committed comparison intact.
  70  |   await input.fill('an unfinished question');
  71  |   await expect(page.getByRole('combobox',{name:'Benchmark measure'})).toHaveValue('preparednessScore');
  72  | });
  73  | 
  74  | for(const theme of ['light','dark']) test(`${theme}: linked evidence keeps local controls and survives a shared view`,async({page})=>{
  75  |   let requests=0;
  76  |   await page.setViewportSize({width:theme==='light'?1440:390,height:900});
  77  |   await page.addInitScript(value=>{
  78  |     localStorage.setItem('appearance',value);
  79  |     Object.defineProperty(navigator,'clipboard',{value:{writeText:async(text:string)=>{(window as Window & {copiedView?:string}).copiedView=text;}}});
  80  |   },theme);
  81  |   await page.route('**/api/compose',route=>route.fulfill({json:{configured:false}}));
  82  |   await page.route('**/api/intent',async route=>{
  83  |     requests++;const request=route.request().postDataJSON();
  84  |     await route.fulfill({json:{plan:{...directPlan(request),layout:'timeline',projectIds:[]},needsComposition:false}});
  85  |   });
  86  |   await page.goto('/');
  87  |   const input=page.getByRole('textbox',{name:'Explore',exact:true});
> 88  |   await input.fill('What connects Isaac’s work across fields?');await input.press('Escape');await input.press('Enter');
      |               ^ Error: locator.fill: Test timeout of 60000ms exceeded.
  89  |   const result=page.getByRole('region',{name:'Connections across the work'});
  90  |   await expect(result).toBeVisible();await expect.poll(()=>requests).toBe(1);
  91  |   await result.getByRole('combobox',{name:'Connection to explore'}).selectOption('listening');
  92  |   await result.getByRole('button',{name:'Outcomes',exact:true}).click();
  93  |   await expect(result.getByRole('heading',{name:'Inside the ChatGPT Lab'})).toBeVisible();
  94  |   await result.locator('summary').first().click();
  95  |   await expect(result.getByRole('button',{name:/^Explore /}).first()).toBeVisible();
  96  |   expect(requests).toBe(1);
  97  |   expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  98  |   await page.getByRole('button',{name:'Copy link to this view'}).click();
  99  |   const shared=await page.evaluate(()=>(window as Window & {copiedView?:string}).copiedView);
  100 |   expect(shared).toContain('#view=');await page.goto(shared!);
  101 |   await expect(page.getByRole('combobox',{name:'Connection to explore'})).toHaveValue('listening');
  102 |   await expect(page.getByRole('button',{name:'Outcomes',exact:true})).toHaveAttribute('aria-pressed','true');
  103 | });
  104 | 
  105 | for (const reducedMotion of ['no-preference','reduce'] as const) test(`ranking refinement settles with preserved controls: ${reducedMotion}`,async({page})=>{
  106 |   await page.emulateMedia({reducedMotion});
  107 |   await page.route('**/api/compose',route=>route.fulfill({json:{configured:false}}));
  108 |   await page.route('**/api/intent',route=>route.fulfill({status:503,json:{}}));
  109 |   await page.goto('/');
  110 |   const input=page.getByRole('textbox',{name:'Explore',exact:true});
  111 |   await input.fill('Rank governments by AI preparedness');await input.press('Escape');await input.press('Enter');
  112 |   const scores=page.getByLabel('Government scores',{exact:true});
  113 |   await expect(scores).toBeVisible();
  114 |   const measure=page.getByRole('combobox',{name:'Benchmark measure'});
  115 |   await measure.focus();
  116 |   await measure.selectOption('compositeScore');
  117 |   await measure.selectOption('preparednessScore');
  118 |   await expect.poll(()=>scores.locator('.canvas-bar strong').evaluateAll(nodes=>{
  119 |     const values=nodes.map(node=>Number(node.textContent));
  120 |     return values.length>1&&values.every((value,index)=>Number.isFinite(value)&&(index===0||values[index-1]>=value));
  121 |   })).toBe(true);
  122 |   await expect.poll(()=>scores.locator('.canvas-bar').evaluateAll(nodes=>nodes.every(node=>getComputedStyle(node).transform==='none'))).toBe(true);
  123 |   await expect(measure).toBeFocused();
  124 |   const facets=page.getByRole('group',{name:'Explore benchmark'});
  125 |   await facets.getByRole('button',{name:'Regions',exact:true}).click();
  126 |   await facets.getByRole('button',{name:'Distribution',exact:true}).click();
  127 |   await expect(facets.getByRole('button',{name:'Distribution',exact:true})).toHaveAttribute('aria-pressed','true');
  128 |   await expect.poll(()=>facets.locator('.portfolio-tab-indicator').evaluate(el=>{
  129 |     const marker=el.getBoundingClientRect(),button=el.parentElement!.getBoundingClientRect();
  130 |     return Math.abs(marker.left-button.left)+Math.abs(marker.width-button.width);
  131 |   })).toBeLessThan(1);
  132 |   await page.emulateMedia({reducedMotion:reducedMotion==='reduce'?'no-preference':'reduce'});
  133 |   await facets.getByRole('button',{name:'Rankings',exact:true}).click();
  134 |   await expect(scores).toBeVisible();
  135 |   await expect(facets.locator('.portfolio-tab-indicator')).toHaveCount(1);
  136 | });
  137 | 
  138 | for(const width of [320,390])test(`submitted questions wrap and resize without clipping at ${width}px`,async({page})=>{
  139 |   let posts=0;
  140 |   await page.setViewportSize({width,height:844});
  141 |   await page.route('**/api/compose',route=>route.fulfill({json:{configured:false}}));
  142 |   await page.route('**/api/intent',route=>{posts++;return route.fulfill({status:503,json:{}});});
  143 |   await page.goto('/');
  144 |   const input=page.getByRole('textbox',{name:'Explore',exact:true});
  145 |   const blankHeight=(await input.boundingBox())!.height;
  146 |   const question='What feedback did Isaac give on Atlas?';
  147 |   await input.fill(question);expect(posts).toBe(0);await input.press('Escape');await input.press('Enter');
  148 |   await expect(page.getByRole('combobox',{name:'Lab work to explore'})).toHaveValue('5');
  149 |   await expect(input).toHaveValue(question);await expect.poll(()=>posts).toBe(1);
  150 |   const display=input;
  151 |   await expect(display).toHaveValue(question);
  152 |   await expect.poll(()=>display.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
  153 |   await expect.poll(async()=>(await display.boundingBox())!.height).toBeGreaterThan(blankHeight);
  154 |   await page.setViewportSize({width:1280,height:900});
  155 |   await expect.poll(async()=>Math.abs((await display.boundingBox())!.height-blankHeight)).toBeLessThan(1);
  156 |   await page.setViewportSize({width,height:844});
  157 |   await expect.poll(async()=>(await display.boundingBox())!.height).toBeGreaterThan(blankHeight);
  158 |   await expect(input).toHaveValue(question);expect(posts).toBe(1);
  159 |   expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  160 | });
  161 | 
  162 | for(const reducedMotion of ['no-preference','reduce'] as const)test(`project image handoff preserves reading and the searched return path: ${reducedMotion}`,async({page})=>{
  163 |   await page.setViewportSize({width:1280,height:900});await page.emulateMedia({reducedMotion});
  164 |   await page.route('**/api/compose',route=>route.fulfill({json:{configured:false}}));
  165 |   await page.route('**/api/intent',route=>route.fulfill({status:503,json:{}}));
  166 |   await page.goto('/');
  167 |   const input=page.getByRole('textbox',{name:'Explore',exact:true});
  168 |   await input.fill('Explore all projects');await input.press('Escape');await input.press('Enter');
  169 |   const search=page.getByRole('searchbox',{name:'Find a project',exact:true});await search.fill('Taiwan');
  170 |   const tile=page.getByRole('button',{name:'Leading AI Literacy Efforts in Taiwan',exact:true});
  171 |   await expect(tile).toBeVisible();await expect.poll(()=>tile.evaluate(el=>getComputedStyle(el).transform)).toBe('none');
  172 |   const samples=page.evaluate(async()=>{
  173 |     const frames:{image:string;reading:string}[]=[];
  174 |     for(let i=0;i<45;i++)await new Promise<void>(resolve=>requestAnimationFrame(()=>{
  175 |       const image=document.querySelector('.portfolio-workbench-visual>a');const reading=document.querySelector('.portfolio-workbench-reader');
  176 |       if(image&&reading)frames.push({image:getComputedStyle(image).transform,reading:getComputedStyle(reading).transform});resolve();
  177 |     }));return frames;
  178 |   });
  179 |   await tile.click();
  180 |   const title=page.getByRole('heading',{name:'AI literacy in Taiwan',exact:true});
  181 |   await expect(title).toBeVisible();await expect(title).toHaveCSS('clip-path','none');
  182 |   const frames=await samples;expect(frames.length).toBeGreaterThan(0);expect(frames.every(frame=>frame.reading==='none')).toBe(true);
  183 |   expect(frames.some(frame=>frame.image!=='none')).toBe(reducedMotion==='no-preference');
  184 |   await expect.poll(()=>page.locator('.portfolio-workbench-visual>a').evaluate(el=>getComputedStyle(el).transform)).toBe('none');
  185 |   await page.getByRole('button',{name:'Back to projects',exact:true}).click();await expect(search).toHaveValue('Taiwan');await expect(tile).toBeFocused();
  186 | });
  187 | 
  188 | for(const width of [320,390])test(`project facets keep every label within its selected surface at ${width}px`,async({page})=>{
```