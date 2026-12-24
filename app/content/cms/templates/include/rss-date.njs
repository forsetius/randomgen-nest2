{% macro twoDigits(value) -%}
  {{- '0' if value < 10 -}}{{- value -}}
{%- endmacro %}

{% macro rssDate(dateTime) -%}
  {%- set utc = dateTime.toInstant().toZonedDateTimeISO('UTC') -%}
  {%- set weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] -%}
  {%- set months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] -%}
  {{ weekdays[utc.dayOfWeek - 1] }}, {{ twoDigits(utc.day) }} {{ months[utc.month - 1] }} {{ ('' ~ utc.year).padStart(4, '0') }} {{ twoDigits(utc.hour) }}:{{ twoDigits(utc.minute) }}:{{ twoDigits(utc.second) }} GMT
{%- endmacro %}
