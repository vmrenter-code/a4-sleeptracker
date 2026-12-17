--Readme document for Victor M. Renteria, vmrenter@uci.edu, vmrenter

App name: Restopia

1. How many assignment points do you believe you completed (replace the *'s with your numbers)?

10/10
- 1/1 The ability to log overnight sleep
- 1/1 The ability to log sleepiness during the day
- 1/1 The ability to view these two categories of logged data
- 2/2 Either using a native device resource or backing up logged data
- 2/2 Following good principles of mobile design
- 2/2 Creating a compelling app
- 1/1 A readme and demo video which explains how these features were implemented and their design rationale

2. How long, in hours, did it take you to complete this assignment?

13 hours 


3. What online resources did you consult when completing this assignment? (list specific URLs)
Forcing iOS mode on every platform: https://ionicframework.com/docs/developing/config 
and https://ionicframework.com/docs/theming/platform-styles
Angular docs: https://angular.dev/overview
Capacitor Preferences: https://capacitorjs.com/docs/apis/preferences


4. What classmates or other individuals did you consult as part of this assignment? What did you discuss?
I asked one classmate how the project was going and the route they were going to take the project. 


5. Is there anything special we need to know in order to run your code?

From the sleeptracker folder, run "npm install" and then "ionic serve" (or "npm start")

Demo video timestamps (A4demo.mov):
  0:00 Today screen (useful initial view)
  0:10 "Going to bed" timer, then "I'm awake" review sheet
  0:25 Logging last night with the morning form
  0:55 Logging sleepiness with one tap, then Undo / 
  1:12 Browser reload showing all data persisted
  1:15 History: filter, edit, swipe to delete, Undo
  1:35 Insights and settings

--Aim for no more than two sentences for each of the following questions.--


6. Did you design your app with a particular type of user in mind? If so, whom?

General adults who want to understand how their sleep affects how alert they feel, without the effort of a medical-style sleep diary. 
They check the app briefly at bedtime, in the morning and a few times during the day, so every log takes a tap or two.

7. Did you design your app specifically for iOS or Android, or both?

iOS. Ionic is forced into iOS mode on every platform, and the app follows iOS conventions: 
a bottom tab bar, large collapsing titles, bottom-sheet modals with Cancel/Save in the toolbar, swipe-to-delete lists, action sheets and compact date pickers.

8. How can a person log overnight sleep in your app? Why did you choose to support logging overnight sleep in this way?

There are two ways, because people log at different times. Tap "Going to bed" at night to start a timer that survives closing the app, then tap "I'm awake" to review and save the night.
 Or tap "Log last night" in the morning, which opens a sheet already filled in with the person's usual bedtime and wake time. 

9. How can a person log sleepiness during the day in your app? Why did you choose to support logging sleepiness in this way?

The Today screen has a strip of seven color-coded buttons (1 = wide awake to 7 = drifting off) and one tap logs the current time instantly, and a toast offers Undo or Details. 
I chose this because experience sampling only works if logging takes almost no effort, especially when someone logs several times a day, like before and after coffee. 

10. How can a person view the data they logged in your app? Why did you choose to support viewing logged data in this way?

History shows both log types in one timeline grouped by day ("Today", "Yesterday", …), with a segmented control to show All.

11. Which feature choose--using a native device resource, backing up logged data, or both?

Backing up logged data

12. If you used a native device resource, what feature did you add? How does this feature change the app's experience for a user?

N/A 

13. If you backed up logged data, where does it back up to?

Capacitor Preferences (src/app/services/storage.service.ts), which uses localStorage on the web and 
UserDefaults/SharedPreferences on a device. 

14. How does your app implement or follow principles of good mobile design?

- Useful initial view: Today changes with the time of day. At night it offers the bedtime timer and shows when you'd wake if you slept now; in the morning it asks how you slept; after logging it shows last night against your goal. It always shows one-tap sleepiness logging, stats and a weekly chart. A new person starts with a blank slate rather than fake data mixed into their real stats. Each empty area explains what will appear there and offers a next step ("Log a night") and an optional "Try with sample data" preview.
- "Uh-oh" button: every save, edit, delete, quick log and timer cancel shows a toast with Undo, instead of an "Are you sure?" dialog. Only "Delete all data" asks for confirmation, and closing a sheet with unsaved changes asks "Discard changes?".
- Error prevention: there's no typed number entry. Times come from pickers that can't go into the future, and the scale is seven fixed buttons. Save is disabled when wake-up is before bedtime, the entry overlaps an existing night, or it's longer than 24 hours. Durations under 1 hour or over 16 hours get a warning, and smart defaults mean most logs need no changes.
- Platform conventions: follows iOS throughout 
