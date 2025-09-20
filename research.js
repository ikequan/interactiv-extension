document.querySelector(
  "body > div:nth-child(678) > div.x1dr59a3.xixxii4.x13vifvy.x1o0tod.xn9wirt.xbqvh2t.x68m4m9.x1hc1fzr.x1mbqufl.x6o7n8i.x16e9yqp.x12w9bfk > div.x1qjc9v5.x9f619.x78zum5.xdt5ytf.x1nhvcw1.xg6iff7.x1c1uobl.xyri2b.x18d9i69 > div > div > div > div > div > div.x1qjc9v5.x78zum5.x1iyjqo2.xeuugli.xdt5ytf.xs83m0k.xozqiw3.x162z183.x2lwn1j > div > div:nth-child(2) > div > div > div > div > div > div > div > div > div.xw2csxc.x1odjw0f.xh8yej3.x18d9i69 > div.x1iyjqo2.xs83m0k.xdl72j9.x3igimt.xedcshv.x1t2pt76.xyamay9.x1l90r2v.xf7dkkf.xv54qhq > div > div > div > div:nth-child(2) > div > div > div:nth-child(1) > div > div.x78zum5.xdt5ytf.x1iyjqo2.x1n2onr6 > div > div > div > div > div > div > div > div > div > div > div.html-div.xdj266r.x14z9mp.xat24cr.x1lziwak.xexx8yu.xyri2b.x18d9i69.x1c1uobl > div > div > div:nth-child(5) > div > div > div.html-div.xdj266r.x14z9mp.xat24cr.x1lziwak.xexx8yu.x18d9i69.x1g0dm76.xpdmqnj.x1n2onr6 > div.html-div.x14z9mp.xat24cr.x1lziwak.xexx8yu.xyri2b.x18d9i69.x1c1uobl.x1gslohp > div:nth-child(5)"
);


aria-label="Comment by Alex Erb about an hour ago"
aria-label="Comment by...."
role="article"

help with js code that get all elements is role and aria-label above


allElements[0].nextSibling
allElements[0].nextSibling.querySelectorAll('[role="article"][aria-label]');
allElements[0].nextSibling.querySelectorAll('[role="article"][aria-label]')[0].innerText

const comments = document.querySelectorAll('[role="article"][aria-label^="Comment by"]');

let comment =  comments[0]
let comment_text = comments[0].innerText

let sub_comments_element = comment.nextSibling
let sub_ccomments= sub_comments_element.querySelectorAll('[role="article"][aria-label]');
sub_ccomments[0].textContent
sub_ccomments[1].textContent

sub_ccomments.forEach(el => {
     let li_list = el.querySelectorAll('ul > li[class]')
     li_list.forEach(li => {
    const reply = findReplyButton(li);
    if (reply) {
      console.log(reply)
     
    }
     })
});

sub_ccomments[9].querySelectorAll('ul > li[class]')



others
document.querySelectorAll('[data-ad-preview="message"][data-ad-comet-preview="message"]');
document.querySelectorAll('[data-ad-preview="message"][data-ad-comet-preview="message"]');
document.querySelectorAll('[data-ad-preview="message"][data-ad-comet-preview="message"]')[0].querySelectorAll('[role="button"]');
document.querySelectorAll('[data-ad-preview="message"][data-ad-comet-preview="message"]')[0].querySelectorAll('[role="button"]')[0].click()
const norm = (s) => (s || '').replace(/\s+/g, ' ').trim().toLowerCase();



const btns = document.querySelectorAll('[role="button"]');
    for (const el of btns) {
        console.log(norm(el.textContent))
      if (norm(el.textContent) === 'view more comments' || norm(el.getAttribute('aria-label')) === 'See more') {
        console.log(el)
         el.click();
      }
    }

    

const norm = (s) => (s || '').replace(/\s+/g, ' ').trim().toLowerCase();


const loadCommentsBtns = document.querySelectorAll('[role="button"]');
for (const el of loadCommentsBtns) {
    if (norm(el.textContent) === 'view more comments' || norm(el.getAttribute('aria-label')) === 'view more comments') {
        el.click();
        
        // Create observer to watch for aria-disabled changes
        const observer = new MutationObserver((mutations) => {
            mutations.forEach((mutation) => {
                if (mutation.type === 'attributes' && mutation.attributeName === 'aria-disabled') {
                    // Check if aria-disabled was removed or set to false
                    const isDisabled = el.getAttribute('aria-disabled');
                    if (!isDisabled || isDisabled === 'false') {
                        el.click();
                        // Optional: disconnect observer after clicking
                        // observer.disconnect();
                    }
                }
            });
        });
        
        // Start observing the element for attribute changes
        observer.observe(el, {
            attributes: true,
            attributeFilter: ['aria-disabled'] // Only watch for aria-disabled changes
        });
    }
}

const norm = (s) => (s || '').replace(/\s+/g, ' ').trim().toLowerCase();

//Step 1: Get main comment container 
const comment_container =  document.querySelectorAll('[style^="width: calc(41.6667% - 16px)"][data-auto-logging-component-type="GeoPageItem"]')[0];



//Step 2: Get loadCommentsBtn and click to load all comments using observer
const loadCommentsBtn = Array.from(comment_container.querySelectorAll('[role="button"] > span.html-span > span[dir="auto"]')).filter(span => span.textContent === 'View more comments').map(span => span.closest('[role="button"]'))[0]
if (loadCommentsBtn) {
    loadCommentsBtn.click();
    // Create observer to watch for aria-disabled changes
    const loadCommentsObserver = new MutationObserver((mutations) => {
        mutations.forEach((mutation) => {
            if (mutation.type === 'attributes' && mutation.attributeName === 'aria-disabled') {
                // Check if aria-disabled was removed or set to false
                const isDisabled = loadCommentsBtn.getAttribute('aria-disabled');
                if (!isDisabled || isDisabled === 'false') {
                    loadCommentsBtn.click();
                    // Optional: disconnect observer after clicking
                    // observer.disconnect();
                }
            }
        });
    });
    
    // Start observing the element for attribute changes
    loadCommentsObserver.observe(loadCommentsBtn, {
        attributes: true,
        attributeFilter: ['aria-disabled'] // Only watch for aria-disabled changes
    });
}

//Step 3: Get all comments and click load more sub comments
const comments = comment_container.querySelectorAll('[role="article"][aria-label^="Comment by"]');

for (const comment of comments){
    const loadSubComment = comment.nextSibling.querySelector('[role="button"]')
    loadSubComment.click()
    const observer = new MutationObserver((mutations) => {
        mutations.forEach((mutation) => {
            if (mutation.type === 'attributes' && mutation.attributeName === 'aria-disabled') {
                // Check if aria-disabled was removed or set to false
                const isDisabled = loadSubComment.getAttribute('aria-disabled');
                if (!isDisabled || isDisabled === 'false') {
                    loadSubComment.click();
                    // Optional: disconnect observer after clicking
                    // observer.disconnect();
                }
            }
        });
    });
    
    // Start observing the element for attribute changes
    observer.observe(loadSubComment, {
        attributes: true,
        attributeFilter: ['aria-disabled'] // Only watch for aria-disabled changes
    });
}

//Step 4: Get all see more buttons and click the to load shortened contents 
const seeMorebtns = comment_container.querySelectorAll('[role="button"]');
    for (const el of seeMorebtns) {
      if (norm(el.textContent) === 'see more' || norm(el.getAttribute('aria-label')) === 'see more') {
         el.click();
      }
}

I want to run Step 1 -> Step 2, wait for Step 2 to finish, Step 3 and Step 4




function processCommentsWithCallback(comments, onComplete) {
    let completed = 0;
    const total = comments.length;
    
    for (const comment of comments) {
        const currentComment = comment.nextSibling.querySelector('[role="button"]');
        currentComment.click();
        
        const observer = new MutationObserver((mutations) => {
            mutations.forEach((mutation) => {
                if (mutation.type === 'attributes' && mutation.attributeName === 'aria-disabled') {
                    const isDisabled = currentComment.getAttribute('aria-disabled');
                    if (!isDisabled || isDisabled === 'false') {
                        currentComment.click();
                        observer.disconnect();
                        completed++;
                        
                        if (completed === total) {
                            onComplete();
                        }
                    }
                }
            });
        });
        
        observer.observe(currentComment, {
            attributes: true,
            attributeFilter: ['aria-disabled']
        });
    }
}

// Usage
processCommentsWithCallback(comments, () => {
    console.log('All observers have completed their tasks');
    // Run your code here
});

<div aria-label="Reply as The Culture Capitol" class="xzsf02u x1a2a7pz x1n2onr6 x14wi4xw notranslate" contenteditable="true" role="textbox" spellcheck="true" tabindex="0" aria-placeholder="Reply as The Culture Capitol" data-lexical-editor="true" style="user-select: text; white-space: pre-wrap; word-break: break-word;"><p class="xdj266r x14z9mp xat24cr x1lziwak" dir="auto"><span class="xv78j7m" spellcheck="false" data-lexical-text="true">Sondra Angello Herring</span><span data-lexical-text="true"> </span></p></div>

editor = comments[0].querySelector('[role="textbox"][aria-label^="Reply as The "][contenteditable="true"]');

