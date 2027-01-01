/* BUILD 0.5.566 — load Runner dossier/map data in Runner mode, never in Player mode. */
(() => {
  'use strict';
  const host=document.getElementById('runnerCaseWorkspace');
  const soloHost=document.getElementById('caseWorkspace');
  if(!host)return;
  let dossierCases=[];
  let selectedCaseId=null;
  let loaded=false;
  let loading=false;
  let loadError='';

  const make=(tag,className='',text='')=>{
    const node=document.createElement(tag);
    if(className)node.className=className;
    if(text!==undefined&&text!==null)node.textContent=String(text);
    return node;
  };
  const text=(parent,tag,className,value)=>{
    if(value===undefined||value===null||value==='')return null;
    const node=make(tag,className,value);parent.append(node);return node;
  };
  const label=(parent,value,cls='gm-eyebrow')=>text(parent,'div',cls,value);
  const paragraph=(parent,value,cls='')=>text(parent,'p',cls,value);
  const panel=(parent,title,kicker='',cls='')=>{
    const section=make('section','gm-panel '+cls);
    if(kicker)label(section,kicker);
    text(section,'h3','gm-panel-title',title);
    parent.append(section);return section;
  };
  const divider=parent=>parent.append(make('div','gm-divider'));
  const getCase=id=>dossierCases.find(item=>item.id===id);
  const locationById=(c,id)=>c.locations.find(item=>item.id===id);
  const clueByIndex=(c,index)=>c.clues.find(item=>item.index===index);
  const nodeMap=c=>new Map(c.investigationFlow.nodes.map(n=>[n.id,n]));
  const skillText=arr=>Array.isArray(arr)&&arr.length?arr.join(' · '):'';

  function addBackButton(parent){
    const back=make('button','gm-back-button','← ALL CASES');
    back.type='button';back.addEventListener('click',()=>{selectedCaseId=null;render();window.scrollTo({top:0,behavior:'auto'});});
    parent.append(back);
  }

  function renderIndex(){
    host.replaceChildren();
    const head=make('div','gm-library-heading');
    label(head,'LAPD RESTRICTED ARCHIVES · GAME RUNNER');
    text(head,'h2','gm-library-title','CASE FILES');
    paragraph(head,'Complete case dossiers. Spoilers, hidden truth, NPC motivations and all investigation routes are visible in this workspace.');
    host.append(head);
    const grid=make('div','gm-case-library-grid');
    dossierCases.forEach((c,index)=>{
      const card=make('button','gm-case-library-card');
      card.type='button';
      label(card,String(index+1).padStart(2,'0')+' / '+(c.arc||'ACTIVE INVESTIGATION'),'gm-case-number');
      text(card,'h3','gm-case-card-title',c.title);
      text(card,'p','gm-case-card-subtitle',c.subtitle);
      paragraph(card,c.overview.summary,'gm-case-card-summary');
      const meta=make('div','gm-case-card-meta');
      meta.append(make('span','',c.locations.length+' LOCATIONS'),make('span','',c.npcs.length+' NPC FILES'),make('span','',c.clues.length+' CLUES'));
      card.append(meta);
      card.addEventListener('click',()=>{selectedCaseId=c.id;render();window.scrollTo({top:0,behavior:'auto'});});
      grid.append(card);
    });
    host.append(grid);
  }

  function renderOverview(root,c){
    const summary=panel(root,'CASE SUMMARY','01 / CASE OVERVIEW','gm-case-summary');
    paragraph(summary,c.overview.summary,'gm-case-lede');
    const spoiler=make('div','gm-spoiler-panel');
    label(spoiler,'GAME RUNNER ONLY · FULL SPOILERS');
    text(spoiler,'h4','gm-subheading','WHAT REALLY HAPPENED');
    paragraph(spoiler,c.overview.spoilerTruth,'gm-spoiler-truth');
    summary.append(spoiler);
    const truthGrid=make('div','gm-truth-grid');
    const motives=make('article','gm-truth-card');
    label(motives,'MOTIVES & PRESSURES');paragraph(motives,c.overview.motiveWeb);
    const independent=make('article','gm-truth-card');
    label(independent,'INDEPENDENT TRUTH');paragraph(independent,c.overview.independentTruth);
    truthGrid.append(motives,independent);summary.append(truthGrid);
  }

  function renderBriefing(root,c){
    const briefing=panel(root,'DEPUTY CHIEF HOLDEN','02 / READ TO THE PLAYERS','gm-briefing-panel');
    const dialogue=make('blockquote','gm-chief-dialogue');
    label(dialogue,c.chiefBriefing.speaker||'DEPUTY CHIEF HOLDEN','gm-dialogue-speaker');
    paragraph(dialogue,c.chiefBriefing.dialogue,'gm-dialogue-text');
    briefing.append(dialogue);
    if(c.chiefBriefing.objectives?.length){
      label(briefing,'WHAT HOLDEN EXPECTS');
      const list=make('ul','gm-objective-list');
      c.chiefBriefing.objectives.forEach(item=>list.append(make('li','',item)));
      briefing.append(list);
    }
  }

  function renderLocations(root,c){
    const section=panel(root,'LOCATION FILES','03 / SCENES & EVIDENCE','gm-locations-panel');
    paragraph(section,'Each location includes an environment description, the evidence that can be recovered there and the investigative approaches available to the Game Runner. Map coordinates are retained for direct navigation.','gm-section-intro');
    const list=make('div','gm-location-list');
    c.locations.forEach((loc,index)=>{
      const card=make('article','gm-location-card');
      card.id='gm-location-'+loc.id;
      const head=make('div','gm-location-head');
      const copy=make('div','gm-location-heading-copy');
      label(copy,'LOCATION '+String(index+1).padStart(2,'0')+(loc.sector?' · '+loc.sector.toUpperCase():''),'gm-location-kicker');
      text(copy,'h4','gm-location-title',loc.name);
      if(loc.shortDescription)paragraph(copy,loc.shortDescription,'gm-location-short');
      head.append(copy);
      if(loc.terminal)head.append(make('span','gm-terminal-tag','FINAL SCENE'));
      card.append(head);
      const environment=make('div','gm-environment-card');
      label(environment,'ENVIRONMENT · READ OR PARAPHRASE');
      paragraph(environment,loc.environment,'gm-environment-text');
      card.append(environment);
      if(loc.unlockLead){
        const lead=make('div','gm-location-lead');
        label(lead,'HOW THE TEAM GETS HERE');paragraph(lead,loc.unlockLead);
        card.append(lead);
      }
      if(loc.routeNote){
        const route=make('div','gm-location-route-note');
        label(route,'ROUTE / PREREQUISITE NOTE');paragraph(route,loc.routeNote);
        card.append(route);
      }
      if(loc.clues?.length){
        const clueBlock=make('div','gm-location-clues');
        label(clueBlock,'EVIDENCE AVAILABLE HERE');
        loc.clues.forEach(clue=>{
          const row=make('div','gm-location-clue');
          const top=make('div','gm-clue-topline');
          text(top,'strong','',clue.title);
          text(top,'span','gm-clue-type',(clue.type||'EVIDENCE').toUpperCase());
          row.append(top);paragraph(row,clue.summary);
          if(clue.redHerring)row.append(make('span','gm-warning-tag','RED HERRING'));
          if(clue.ambiguous)row.append(make('span','gm-amber-tag','AMBIGUOUS EVIDENCE'));
          if(clue.redHerringNote)paragraph(row,clue.redHerringNote,'gm-private-note');
          if(clue.interpretationNote)paragraph(row,clue.interpretationNote,'gm-private-note');
          clueBlock.append(row);
        });
        card.append(clueBlock);
      }else{
        paragraph(card,'No specific clue record is currently attached to this location. Use its actions and scene information to guide play.','gm-muted-note');
      }
      if(loc.actions?.length){
        const actions=make('details','gm-location-actions');
        const summary=make('summary','','INVESTIGATION APPROACHES · '+loc.actions.length);
        actions.append(summary);
        loc.actions.forEach(action=>{
          const a=make('article','gm-action-card');
          text(a,'h5','gm-action-title',action.title);
          paragraph(a,action.prompt,'gm-action-prompt');
          if(action.suggestedChecks.length){
            const checks=make('div','gm-check-row');
            label(checks,'SUGGESTED CHECKS','gm-inline-kicker');
            text(checks,'span','',skillText(action.suggestedChecks));
            a.append(checks);
          }
          if(action.checkGuidance)paragraph(a,action.checkGuidance,'gm-action-guidance');
          action.outcomes.forEach(outcome=>{
            const outcomeCard=make('div','gm-action-outcome gm-outcome-'+outcome.outcome);
            label(outcomeCard,outcome.outcome.toUpperCase(),'gm-outcome-label');
            paragraph(outcomeCard,outcome.text);
            if(outcome.bonusText)paragraph(outcomeCard,outcome.bonusText,'gm-bonus-note');
            if(outcome.clueIndices.length){
              const found=outcome.clueIndices.map(i=>clueByIndex(c,i)?.title||('CLUE '+(i+1))).join(' · ');
              paragraph(outcomeCard,'Evidence: '+found,'gm-outcome-links');
            }
            if(outcome.unlocks.length){
              const next=outcome.unlocks.map(id=>locationById(c,id)?.name||id).join(' · ');
              paragraph(outcomeCard,'Leads to: '+next,'gm-outcome-links');
            }
            a.append(outcomeCard);
          });
          if(action.failForward)paragraph(a,action.failForward,'gm-fail-forward');
          actions.append(a);
        });
        card.append(actions);
      }
      if(loc.nextStep)paragraph(card,'NEXT STEP · '+loc.nextStep,'gm-next-step');
      if(loc.mapPoint){
        const mapButton=make('button','gm-map-button','LOCATE ON CITY MAP');
        mapButton.type='button';
        mapButton.addEventListener('click',()=>window.dispatchEvent(new CustomEvent('br:locate-case-scene',{detail:{caseId:c.id,sceneId:loc.id,returnView:'cases',returnMode:'runner',mapMode:'runner'}})));
        card.append(mapButton);
      }
      list.append(card);
    });
    section.append(list);
  }

  function renderNpcs(root,c){
    const section=panel(root,'NPC DOSSIERS','04 / PEOPLE IN THE CASE','gm-npc-panel');
    paragraph(section,'These notes are for the Game Runner. Keep each character’s private knowledge separate from what they are prepared to tell the investigators.','gm-section-intro');
    const grid=make('div','gm-npc-grid');
    c.npcs.forEach(npc=>{
      const card=make('article','gm-npc-card');
      label(card,'PERSONNEL FILE · '+npc.appearsAt.length+' LOCATION(S)','gm-npc-kicker');
      text(card,'h4','gm-npc-name',npc.name);
      paragraph(card,npc.role,'gm-npc-role');
      const motive=make('div','gm-npc-motivation');
      label(motive,'MOTIVATION / PRESSURE');paragraph(motive,npc.motivation);
      const secret=make('div','gm-npc-secret');
      label(secret,'HIDDEN KNOWLEDGE');paragraph(secret,npc.hiddenKnowledge);
      card.append(motive,secret);
      if(npc.appearsAt.length){
        const places=make('div','gm-npc-places');
        label(places,'APPEARS AT','gm-inline-kicker');
        npc.appearsAt.forEach(id=>{
          const loc=locationById(c,id);
          if(!loc)return;
          const jump=make('button','gm-inline-link',loc.name);jump.type='button';
          jump.addEventListener('click',()=>document.getElementById('gm-location-'+id)?.scrollIntoView({behavior:'smooth',block:'start'}));
          places.append(jump);
        });
        card.append(places);
      }
      paragraph(card,npc.gameRunnerCue,'gm-npc-cue');
      grid.append(card);
    });
    section.append(grid);
  }

  function renderClueIndex(root,c){
    const section=panel(root,'EVIDENCE INDEX','05 / CLUE REFERENCE','gm-evidence-panel');
    const grid=make('div','gm-evidence-grid');
    c.clues.forEach(clue=>{
      const card=make('article','gm-evidence-card');
      const top=make('div','gm-evidence-top');
      label(top,'CLUE '+String(clue.index+1).padStart(2,'0'),'gm-evidence-index');
      text(top,'span','gm-clue-type',(clue.type||'EVIDENCE').toUpperCase());
      card.append(top);
      text(card,'h4','gm-evidence-title',clue.title);
      paragraph(card,clue.summary);
      paragraph(card,'SOURCE · '+(clue.source||'UNASSIGNED'),'gm-evidence-source');
      if(clue.redHerring)card.append(make('span','gm-warning-tag','RED HERRING'));
      if(clue.ambiguous)card.append(make('span','gm-amber-tag','AMBIGUOUS EVIDENCE'));
      grid.append(card);
    });
    section.append(grid);
  }

  function renderFlow(root,c){
    const section=panel(root,'INVESTIGATION FLOW','06 / CLUE & LOCATION CONNECTIONS','gm-flow-panel');
    paragraph(section,'Use this as a Game Runner reference, not a mandatory sequence. Alternative clue sets are shown as separate routes; several actions may converge on the same location.','gm-section-intro');
    const nodes=nodeMap(c);
    const groups=[
      ['evidence','LOCATION → EVIDENCE','gm-flow-evidence'],
      ['unlock','EVIDENCE → LOCATION','gm-flow-unlock'],
      ['prerequisite','PREREQUISITE CLUES','gm-flow-prerequisite'],
      ['direct','DIRECT LOCATION LEADS','gm-flow-direct'],
      ['person','NPC APPEARANCES','gm-flow-person'],
      ['cross-case','CROSS-CASE CONNECTIONS','gm-flow-crosscase']
    ];
    const board=make('div','gm-flow-board');
    groups.forEach(([type,title,cls])=>{
      const edges=c.investigationFlow.edges.filter(e=>e.type===type);
      if(!edges.length)return;
      const details=make('details','gm-flow-group '+cls);
      if(['evidence','unlock','cross-case'].includes(type))details.open=true;
      const summary=make('summary','gm-flow-group-heading');
      text(summary,'span','',title);
      text(summary,'span','gm-flow-count',edges.length+' LINKS');
      details.append(summary);
      const list=make('div','gm-flow-edge-list');
      edges.forEach(edge=>{
        const row=make('div','gm-flow-edge');
        const from=nodes.get(edge.from),to=nodes.get(edge.to);
        const left=make('div','gm-flow-node gm-flow-node-'+(from?.type||'other'));
        label(left,from?.type||'SOURCE','gm-flow-node-type');
        text(left,'strong','gm-flow-node-name',from?.label||edge.from);
        const arrow=make('div','gm-flow-arrow');
        text(arrow,'span','gm-flow-edge-label',edge.label);
        text(arrow,'span','gm-flow-arrow-glyph','→');
        const right=make('div','gm-flow-node gm-flow-node-'+(to?.type||'other'));
        label(right,to?.type||'DESTINATION','gm-flow-node-type');
        text(right,'strong','gm-flow-node-name',to?.label||edge.to);
        row.append(left,arrow,right);
        if(edge.note)paragraph(row,edge.note,'gm-flow-edge-note');
        list.append(row);
      });
      details.append(list);board.append(details);
    });
    section.append(board);
  }

  function renderPressure(root,c){
    const section=panel(root,'CASE PRESSURE & COUNTDOWN','07 / ESCALATION','gm-pressure-panel');
    paragraph(section,c.casePressure.summary,'gm-pressure-summary');
    if(c.casePressure.events.length){
      const list=make('div','gm-countdown-list');
      c.casePressure.events.forEach(event=>{
        const card=make('article','gm-countdown-card');
        label(card,'SHIFT '+event.shift,'gm-countdown-shift');
        text(card,'h4','gm-countdown-title',event.event);
        paragraph(card,'IF IGNORED · '+event.ifIgnored,'gm-countdown-consequence');
        if(event.interventionChecks?.length)paragraph(card,'POSSIBLE INTERVENTION · '+event.interventionChecks.join(' · '),'gm-countdown-checks');
        if(event.interventionDescription)paragraph(card,event.interventionDescription,'gm-countdown-guidance');
        if(event.heatDelta)paragraph(card,'HEAT CHANGE · +'+event.heatDelta+' · '+(event.heatReason||''),'gm-countdown-heat');
        list.append(card);
      });
      section.append(list);
    }
  }

  function renderSetPieces(root,c){
    if(!c.setPieces.length)return;
    const section=panel(root,'CHASES & ENCOUNTER SET-PIECES','08 / SCENE MANAGEMENT','gm-setpiece-panel');
    c.setPieces.forEach(piece=>{
      const card=make('article','gm-setpiece-card');
      label(card,(piece.type||'SET PIECE')+' · '+(locationById(c,piece.sceneId)?.name||piece.sceneId||''),'gm-setpiece-kicker');
      if(piece.trigger){text(card,'h4','gm-subheading','TRIGGER');paragraph(card,piece.trigger);}
      if(piece.objective){text(card,'h4','gm-subheading','OBJECTIVE');paragraph(card,piece.objective);}
      if(piece.cards)paragraph(card,piece.cards,'gm-setpiece-rules');
      if(piece.combatants?.length)paragraph(card,'OPPOSITION · '+piece.combatants.join(' · '),'gm-setpiece-opposition');
      if(piece.after)paragraph(card,'AFTERMATH · '+piece.after,'gm-setpiece-aftermath');
      section.append(card);
    });
  }

  function renderResolution(root,c){
    const section=panel(root,'FINAL CONFRONTATION & OUTCOMES','09 / RESOLUTION','gm-resolution-panel');
    paragraph(section,c.resolution.confrontation,'gm-resolution-summary');
    const list=make('div','gm-outcome-list');
    c.resolution.outcomes.forEach((outcome,index)=>{
      const row=make('div','gm-outcome-card');
      label(row,'OUTCOME '+String(index+1).padStart(2,'0'));
      paragraph(row,outcome);
      list.append(row);
    });
    section.append(list);
  }

  function renderConnections(root,c){
    if(!c.campaignConnections.length&&!c.discoveries.length&&!c.redHerrings.length)return;
    const section=panel(root,'CAMPAIGN CONNECTIONS & MISDIRECTION','10 / WIDER CAMPAIGN','gm-connections-panel');
    c.campaignConnections.forEach(link=>{
      const card=make('article','gm-connection-card');
      label(card,link.kind||'CROSS-CASE LEAD');
      text(card,'h4','gm-connection-title',link.targetTitle||link.caseId);
      paragraph(card,link.text);
      if(link.nextStep)paragraph(card,'FOLLOW-UP · '+link.nextStep,'gm-connection-next');
      section.append(card);
    });
    c.redHerrings.forEach(note=>{
      const card=make('article','gm-red-herring-card');
      label(card,'DELIBERATE MISDIRECTION');paragraph(card,note);
      section.append(card);
    });
  }

  function renderDossier(c){
    host.replaceChildren();
    const header=make('div','gm-dossier-header');
    addBackButton(header);
    label(header,'GAME RUNNER · COMPLETE CASE DOSSIER','gm-dossier-kicker');
    text(header,'h1','gm-dossier-title',c.title);
    text(header,'p','gm-dossier-subtitle',c.subtitle);
    text(header,'p','gm-dossier-theme',(c.arc?c.arc+' · ':'')+c.theme);
    host.append(header);
    renderOverview(host,c);
    renderBriefing(host,c);
    renderLocations(host,c);
    renderNpcs(host,c);
    renderClueIndex(host,c);
    renderFlow(host,c);
    renderPressure(host,c);
    renderSetPieces(host,c);
    renderResolution(host,c);
    renderConnections(host,c);
  }

  function publishRunnerMapIndex(){
    const stored=BRStorage.getJSON('br-runner-case-map-index-v1',null);
    const generated=Array.isArray(stored?.locations)?stored.locations.filter(item=>String(item.caseId||'').startsWith('generated-')):[];
    const locations=dossierCases.flatMap(c=>c.locations.filter(loc=>loc.mapPoint&&Number.isFinite(Number(loc.mapPoint.x))&&Number.isFinite(Number(loc.mapPoint.y))).map(loc=>({
      id:loc.id,caseId:c.id,caseTitle:c.title,
      displayName:loc.name||'CASE LOCATION',mapLabel:loc.name||'CASE LOCATION',
      short:loc.shortDescription||'Investigation location',overview:loc.environment||loc.shortDescription||'Investigation location.',
      sectorName:loc.mapPoint.sectorName||loc.sector||'Los Angeles',mapPoint:loc.mapPoint,visited:false,active:false
    })));
    BRStorage.setJSON('br-runner-case-map-index-v1',{version:1,title:'ALL CASE FILE LOCATIONS',updatedAt:new Date().toISOString(),locations:[...locations,...generated]});
    window.dispatchEvent(new Event('citymap:case-index-changed'));
  }

  function loadDossiers(){
    if(loaded||loading)return;
    loading=true;
    host.replaceChildren(make('p','muted','Loading Game Runner case dossiers…'));
    fetch('./data/game-runner-cases.json?build=05566')
      .then(response=>{if(!response.ok)throw new Error('Unable to load the independent Game Runner case library.');return response.json();})
      .then(data=>{
        dossierCases=data.cases||[];
        loaded=true;loading=false;
        publishRunnerMapIndex();
        render();
      })
      .catch(error=>{
        loading=false;loadError='GAME RUNNER CASE DOSSIERS UNAVAILABLE. '+error.message;
        render();
      });
  }

  function render(){
    const runnerMode=document.documentElement.dataset.mode!=='player';
    host.hidden=!runnerMode;
    if(soloHost)soloHost.hidden=runnerMode;
    if(!runnerMode||!document.getElementById('view-cases')?.classList.contains('active'))return;
    if(loadError){host.replaceChildren(make('p','gm-load-error',loadError));return;}
    if(!loaded){loadDossiers();return;}
    const selected=getCase(selectedCaseId);
    if(selected)renderDossier(selected);else renderIndex();
  }

  window.addEventListener('br:case-workspace-mode',event=>{
    const runner=event.detail?.mode==='runner';
    host.hidden=!runner;if(soloHost)soloHost.hidden=runner;
    if(runner){selectedCaseId=null;render();}
  });
  window.addEventListener('br:view-shown',event=>{
    const runnerMode=event.detail?.mode!=='player';
    host.hidden=!runnerMode;if(soloHost)soloHost.hidden=runnerMode;
    if(runnerMode){
      // Refresh the Game Runner map reference on entry to any Runner section,
      // but never fetch spoiler dossiers in Player mode.
      loadDossiers();
      if(event.detail?.view==='cases')render();
    }
  });
  window.addEventListener('br:case-map-open-scene',event=>{
    const detail=event.detail||{};
    if(document.documentElement.dataset.mode==='player'||!detail.caseId||!detail.sceneId)return;
    selectedCaseId=detail.caseId;
    render();
    requestAnimationFrame(()=>{
      document.getElementById('gm-location-'+detail.sceneId)?.scrollIntoView({behavior:'smooth',block:'start'});
      const target=document.getElementById('gm-location-'+detail.sceneId);
      if(target){target.classList.add('gm-location-highlight');setTimeout(()=>target.classList.remove('gm-location-highlight'),1700);}
    });
  });

  if(document.documentElement.dataset.mode!=='player')loadDossiers();
})();
