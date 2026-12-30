import { expect, test } from '@playwright/test';

for (const mobile of [false,true]) {
  test('Results guidance follows one field at a time on ' + (mobile ? 'phone' : 'desktop'), async ({page}) => {
    await page.setViewportSize(mobile ? {width:360,height:740} : {width:1536,height:850});
    const claims:string[]=[];
    const subjects=['Combined Mathematics','Physics','Chemistry'];
    const grades=['B','A','A'];
    let saves=0;
    await page.route('**/backend-api/**', route=>{
      const path=new URL(route.request().url()).pathname;
      if (path.endsWith('/auth/me')) return route.fulfill({json:{success:true,data:{user:{
        id:'student',role:'USER',pendingGuides:['results']
      }}}});
      if (path.endsWith('/csrf')) return route.fulfill({json:{headerName:'X-Test',token:'test'}});
      if (path.includes('/user/guides/')) {
        claims.push(path);
        return route.fulfill({json:{show:true}});
      }
      if(path.endsWith('/after-al/results')) {
        if(route.request().method()==='POST') saves++;
        return mobile ? route.fulfill({status:204}) : route.fulfill({json:{
          id:'example',stream:'Physical Science',district:'Ampara',examYear:'2025/26',
          subject1:subjects[0],subject2:subjects[1],subject3:subjects[2],
          subject1Grade:'B',subject2Grade:'A',subject3Grade:'A',zScore:1.7832
        }});
      }
      return route.fulfill({json:[]});
    });
    await page.goto('/after-al/results');
    const tip=page.locator('[data-guide="results"]');
    const next=tip.getByRole('button',{name:'Next'});
    const field=(name:string)=>page.locator('[data-result-field="'+name+'"], [data-result-subject="'+name+'"] input');
    const anchor=async(name:string)=>{
      await expect(tip).toHaveAttribute('data-field',name);
      await expect(tip).toBeVisible();
      await expect.poll(async()=>{
        const b=await field(name).boundingBox(), h=await page.locator('[data-tip-ring]').boundingBox();
        return b&&h&&Math.abs(b.x-h.x-4)<2&&Math.abs(b.y-h.y-4)<2;
      }).toBe(true);
    };
    await anchor('stream');
    await expect(tip).toContainText('Choose your A/L stream');
    await expect(tip).not.toContainText(/Physics|1.8420|Chemistry/);
    await page.waitForTimeout(280);
    await test.info().attach('stream',{body:await page.screenshot(),contentType:'image/png'});
    if(mobile) await field('stream').selectOption('Physical Science');
    else await next.click();
    await anchor('district');
    if(mobile) await field('district').selectOption('Ampara');
    else await next.click();
    for (let i=0;i<3;i++) {
      const key='subject'+(i+1);
      await anchor(key);
      if(mobile){
        await field(key).click();
        await expect(tip).toBeHidden();
        await page.getByRole('option',{name:subjects[i],exact:true}).click();
      } else await next.click();
      await anchor(key+'Grade');
      if(mobile) await field(key+'Grade').selectOption(grades[i]);
      else await next.click();
    }
    await anchor('zScore');
    if(mobile) await field('zScore').fill('1.7832');
    await next.click();
    await anchor('save');
    expect(claims).toEqual([]);
    await tip.getByRole('button',{name:'Back'}).click();
    await anchor('zScore');
    await field('cgtMarks').click();
    await anchor('cgtMarks');
    await tip.getByRole('button',{name:'Skip'}).click();
    await anchor('zScore');
    await next.click();
    await tip.getByRole('button',{name:'Got it'}).click();
    await expect.poll(()=>claims.length).toBe(1);
    expect(saves).toBe(0);
    await expect(field('stream')).toHaveValue('Physical Science');
    await expect(field('district')).toHaveValue('Ampara');
    await expect(field('zScore')).toHaveValue('1.7832');
    for(let i=0;i<3;i++) {
      await expect(field('subject'+(i+1))).toHaveValue(subjects[i]);
      await expect(field('subject'+(i+1)+'Grade')).toHaveValue(grades[i]);
    }
  });
}

for (const width of [360, 1440]) {
  test('Edit saved results and submit only current values at ' + width, async ({page}) => {
    await page.setViewportSize({width, height:800});
    let result: Record<string,unknown> = {
      stream:'Physical Science', district:'Ampara', examYear:'2025/26', zScore:1.7832,
      subject1:'Combined Mathematics', subject1Grade:'B', subject2:'Physics', subject2Grade:'A',
      subject3:'Chemistry', subject3Grade:'A', englishGrade:'C', olEnglish:'A',
      olMathematics:'C', olScience:'B', olLanguage:'S', cgtMarks:29
    };
    let saves=0;
    await page.route('**/backend-api/**', route => {
      const path=new URL(route.request().url()).pathname;
      if(path.endsWith('/auth/me')) return route.fulfill({json:{success:true,data:{user:{
        id:'student',role:'USER',pendingGuides:[]
      }}}});
      if(path.endsWith('/csrf')) return route.fulfill({json:{headerName:'X-Test',token:'test'}});
      if(path.endsWith('/after-al/results')){
        if(route.request().method()==='POST'){
          saves++;
          result=route.request().postDataJSON();
        }
        return route.fulfill({json:{...result,id:'example',updatedAt:'2026-12-29T12:00:0'+saves+'Z'}});
      }
      return route.fulfill({json:[]});
    });
    await page.goto('/after-al/results');
    const f=(name:string)=>page.locator('[data-result-field="'+name+'"], [data-result-subject="'+name+'"] input');
    const choose=async (i:number, name:string)=>{
      await f('subject'+i).click();
      await page.getByRole('option',{name,exact:true}).click();
      await expect(f('subject'+i)).toHaveValue(name);
    };
    await expect(f('subject3')).toHaveValue('Chemistry');
    await f('subject3').fill('Infor');
    await f('subject3').blur();
    await expect(f('subject3')).toHaveValue('');
    await expect(f('subject3Grade')).toHaveValue('');
    await choose(3,'Information & Communication Technology (ICT)');
    await expect(f('subject3Grade')).toHaveValue('');
    await expect(f('subject2Grade')).toHaveValue('A');
    await choose(3,'Chemistry');
    await f('subject3Grade').selectOption('B');
    await f('district').selectOption('Jaffna');
    await expect(f('zScore')).toHaveValue('1.7832');
    await f('stream').selectOption('Arts');
    await expect(f('zScore')).toHaveValue('');
    await expect(f('district')).toHaveValue('Jaffna');
    for (const i of [1,2,3]) {
      await expect(f('subject'+i)).toHaveValue('');
      await expect(f('subject'+i+'Grade')).toHaveValue('');
      await choose(i,['Tamil','English','History'][i-1]);
      await f('subject'+i+'Grade').selectOption('A');
    }
    for(const key of ['englishGrade','olEnglish','olMathematics','olScience','olLanguage']){
      await f(key).selectOption('');
      await expect(f(key)).toHaveValue('');
    }
    await f('cgtMarks').fill('');
    await f('save').click();
    expect(saves).toBe(0);
    await f('zScore').fill('0.97519');
    await expect(f('save')).toBeDisabled();
    await expect(page.getByText(/Use up to 4 decimal/)).toBeVisible();
    await f('zScore').fill('-0.1234');
    await expect(f('save')).toBeEnabled();
    await f('zScore').fill('0.9752');
    await f('save').click();
    await expect(page).toHaveURL(/after-al\/eligibility/);
    expect(saves).toBe(1);
    expect(result).toEqual({stream:'Arts',district:'Jaffna',examYear:'2025/26',zScore:0.9752,
      subject1:'Tamil',subject2:'English',subject3:'History',subject1Grade:'A',subject2Grade:'A',subject3Grade:'A'});
  });
}
