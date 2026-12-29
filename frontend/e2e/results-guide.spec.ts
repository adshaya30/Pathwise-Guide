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
    for(const key of ['englishGrade','cgtMarks','zScore','olEnglish','olMathematics','olScience','olLanguage']){
      await anchor(key);
      if(key==='zScore' && mobile) await field(key).fill('1.7832');
      await next.click();
    }
    await anchor('save');
    expect(claims).toEqual([]);
    await tip.getByRole('button',{name:'Back'}).click();
    await anchor('olLanguage');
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
